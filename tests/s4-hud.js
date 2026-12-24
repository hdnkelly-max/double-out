// HUD readability (backlog 72 and 41), DEFAULT ON, kill switch ?hud=0 (with the S4 flag). usage: node tests/s4-hud.js [dir] [WxH ...] [off|x501|pairs|money ...]  (a subset keeps one command short on a busy box)   (default both 390x844 and 360x640; one viewport per command stays well under 10 minutes)
//   env HUDSHOTS=<dir> writes stills: <format>_<W>.png for 501, pairs, money and checkout.
// OFF (?hud=0): no html.hud2, no stylesheet, the bug is src's (38 px score, the old 9-11 px type), no hint element.
// ON, at 390x844 and 360x640 with a 34 px bottom inset, in a 501 match, a pairs night and a money match, each at my throw:
//   no text in the HUD (the bug, the top strip) computes under 12 px; the bug does not overlap the board rect (V.lkRects().board) or the pull pad rect;
//   it ends at the bottom inset and fits inside the screen; one layout (same box, row, foot and type sizes) for all three formats; the score is the
//   biggest type in it (at least 2x the name); a finishable score (121) shows the checkout hint with a suggested route and an alternative, 301 shows none;
//   the pairs board and the routes sheet are folded away; gold only on the Worlds trim; rendering writes nothing to the game state; no page errors.
// 24 Dec (S5 look, tc/look/40hud.js): the ON half now measures the new dock, on purpose. Header row gone (the leg is in the strip), the thrower's row is the tall one and holds the
//   three darts, the dock paints down through the home-indicator inset and its last line ends above it, the header is laid over the board. Same promises as before: 12 px floor,
//   nothing over the board or the pad, one layout for 501, pairs and money, 44 px targets, a hint only on a finish, nothing written to the game. ?look=0 keeps the old dock.
// Nothing here reaches supabase.co: the route aborts it and the browser resolves only localhost.
const path = require('path'); const dir = path.resolve(process.argv[2] && !/^\d+x\d+$/.test(process.argv[2]) ? process.argv[2] : path.resolve(__dirname, '..'));
const vps = process.argv.slice(2).filter(a => /^\d+x\d+$/.test(a)).map(a => a.split('x').map(Number)); if (!vps.length) vps.push([390, 844], [360, 640]);
const only = process.argv.slice(2).filter(a => /^(off|x501|pairs|money)$/.test(a)); const want = k => !only.length || only.includes(k); const SH = process.env.HUDSHOTS; const fail = [], out = {};
(async () => {
  const R = await require('./_hud-rig').rig(dir);
  const shot = async (p, n) => { if (SH) { require('fs').mkdirSync(SH, { recursive: true }); await p.screenshot({ path: path.join(SH, n + '.png') }); } };
  const set = (p, o) => p.evaluate(o => { const need = Math.ceil(S.bestOf / 2); S.p[0].score = o.a; S.p[1].score = o.b; S.p[0].legs = 1; S.p[1].legs = 0; S.p[0].darts = 30; S.p[0].pts = 800; S.p[1].darts = 30; S.p[1].pts = 820;
    S.cur = o.cur || 0; S.mateTurn = false; S.dart = 1; S.visit = []; S.busy = false; S.plan = null; S.lastRec = null; updateUI(); try { renderRoutes(); } catch (e) {} }, o);
  const read = p => p.evaluate(() => {
    const bug = document.getElementById('s4bug'), r = e => { if (!e) return null; const k = e.getBoundingClientRect(); return { l: k.left, t: k.top, r: k.right, b: k.bottom, w: k.width, h: k.height }; };
    const vis = e => { const cs = getComputedStyle(e); return cs.display !== 'none' && cs.visibility !== 'hidden' && +cs.opacity > .05 && e.getClientRects().length > 0; };
    const px = e => parseFloat(getComputedStyle(e).fontSize);
    const textEls = root => [...root.querySelectorAll('*')].filter(e => vis(e) && [...e.childNodes].some(n => n.nodeType === 3 && n.textContent.trim()));
    const small = [...(bug ? textEls(bug) : []), ...[...document.querySelectorAll('.s4m-ev')].flatMap(e => [e, ...textEls(e)]).filter(e => vis(e) && [...e.childNodes].some(n => n.nodeType === 3 && n.textContent.trim()))].filter(e => px(e) < 12).map(e => (e.className || e.tagName) + ' ' + px(e) + 'px "' + e.textContent.trim().slice(0, 18) + '"');
    const q = s => bug && bug.querySelector(s), B = V.lkRects().board, pad = document.getElementById('pullPad');
    const gold = bug ? [...bug.querySelectorAll('*')].filter(e => { if (!vis(e)) return false; const cs = getComputedStyle(e); return [cs.color, cs.backgroundColor, cs.borderTopColor].some(c => { const m = c.match(/rgba?\((\d+),\s*(\d+),\s*(\d+)(?:,\s*([\d.]+))?/); return m && (m[4] === undefined || +m[4] > .3) && +m[1] > 170 && +m[2] > 130 && +m[3] < 110 && +m[1] > +m[3] + 80 && Math.abs(+m[1] - +m[2]) < 90 && +m[2] > +m[3] + 50; }); }).map(e => e.className || e.tagName) : [];
    // hit extent at the centre of the control: walk out with elementFromPoint until the element is no longer the control (up to 60 px); the bug's overflow:hidden clips what it clips
    const ext = (sel, cl) => { const el = q(sel); if (!el) return null; const k = el.getBoundingClientRect(), cx = (k.left + k.right) / 2, cy = (k.top + k.bottom) / 2; const hit = (x, y) => { const e = document.elementFromPoint(x, y); return !!(e && e.closest(cl)); };
      if (!hit(cx, cy)) return { h: 0, w: 0, centre: false }; let t = cy, b = cy, l = cx, r = cx; while (cy - t < 60 && hit(cx, t - 1)) t--; while (b - cy < 60 && hit(cx, b + 1)) b++; while (cx - l < 80 && hit(l - 1, cy)) l--; while (r - cx < 80 && hit(r + 1, cy)) r++; return { h: Math.round(b - t + 1), w: Math.round(r - l + 1), centre: true }; };
    const hint = q('.bhint .hl'), alt = q('.bhint .hlt'), boards = document.getElementById('s4Boards');
    return { s4m: document.body.classList.contains('s4m'), hud2: document.documentElement.classList.contains('hud2'), css: !!document.getElementById('s4hudCss'), bugOn: !!bug && vis(bug), cls: bug ? bug.className : '', top: document.body.className.match(/s4m-L\d/) + '',
      bug: r(bug), board: { l: B.x, t: B.y, r: B.x + B.w, b: B.y + B.h }, pad: r(pad), pa: r(document.getElementById('pullArea')), small, gold, vw: innerWidth, vh: innerHeight,
      sig: bug ? { bugH: Math.round(r(bug).h), row: Math.round(r(q('.brow.on') || q('.brow')).h), row2: Math.round(r(q('.brow:not(.on)')).h), ft: Math.round(r(q('.bft')).h), ftB: Math.round(r(q('.bft')).b), sc: px(q('.brow.on .bsc') || q('.bsc')), sub: px(q('.bnm small')), nm: px(q('.brow.on .bnm b')) > 24 ? 27 : px(q('.brow.on .bnm b')) } : null,
      hint: !!hint, hintTxt: hint ? hint.textContent.replace(/\s+/g, ' ').trim() : '', alt: !!alt, altTxt: alt ? alt.textContent.replace(/\s+/g, ' ').trim() : '', hintInside: hint ? (r(hint).l >= r(bug).l - .5 && r(hint).r <= r(bug).r + .5 && r(hint).t >= r(bug).t - .5 && r(hint).b <= r(bug).b + .5) : null,
      altHit: ext('.bhint .hlt', '.hlt'), moreHit: ext('.bmore', '.bmore'), more: !!q('.bmore'), moreTxt: q('.bmore') ? q('.bmore').textContent : '', routesShown: (() => { const h = document.getElementById('routes'); return !!h && getComputedStyle(h).display !== 'none' && [...h.querySelectorAll('.rt')].some(e => e.getClientRects().length > 0 && e.getBoundingClientRect().width > 0); })(),
      btxClipped: (() => { const t = q('.bft .bt'); return !!t && t.scrollWidth > t.clientWidth + 1; })(),
      altInside: alt ? (r(alt).l >= r(bug).l - .5 && r(alt).r <= r(bug).r + .5 && r(alt).t >= r(bug).t - .5 && r(alt).b <= r(bug).b + .5) : null,
      strip: (() => { const b = document.querySelector('.s4m-ev b'); return b ? { clipped: b.scrollWidth > b.clientWidth + 1, t: b.textContent } : null; })(),
      boardsHidden: boards ? getComputedStyle(boards).display === 'none' : true, routesHidden: getComputedStyle(document.getElementById('routes')).display === 'none',
      hdr: q('.bft .bt') ? q('.bft .bt').textContent : '', subs: [...(bug ? bug.querySelectorAll('.bnm small') : [])].map(e => e.textContent), names: [...(bug ? bug.querySelectorAll('.bnm b') : [])].map(e => e.textContent), bmm: q('.bmm') ? q('.bmm').textContent : '' };
  });
  const inter = (a, b) => a && b && Math.min(a.r, b.r) - Math.max(a.l, b.l) > .5 && Math.min(a.b, b.b) - Math.max(a.t, b.t) > .5;
  const models = p => p.evaluate(() => performance.getEntriesByType('resource').map(e => e.name.split('/').pop().split('?')[0]).filter(n => /\.(glb|gltf)$/.test(n)));

  for (const [W, H] of vps) {
    // ---- OFF: src's bug, nothing of the hud ----
    if (want('off') && W === vps[0][0]) { const { ctx, p } = await R.boot(W, H, '?s3=1&s4=1&hud=0', 'x501'); const o = await read(p);
      const sc = await p.evaluate(() => parseFloat(getComputedStyle(document.querySelector('#s4bug .bsc')).fontSize)), f = await p.evaluate(() => parseFloat(getComputedStyle(document.querySelector('#s4bug .bhdr .bt')).fontSize));
      out['off' + W] = { hud2: o.hud2, css: o.css, hint: o.hint, sc, f, small: o.small.length };
      if (o.hud2 || o.css || o.hint || !o.s4m || sc !== (W <= 370 ? 35 : 38) || f !== 11 || !o.small.length) fail.push(`OFF ${W}: ` + JSON.stringify(out['off' + W])); if (p._pe.length) fail.push('OFF page errors ' + p._pe.slice(0, 2)); await ctx.close(); }
    const sigs = {};
    for (const fmt of ['x501', 'pairs', 'money'].filter(want)) {
      const k = `${fmt}_${W}`; const { ctx, p, st } = await R.boot(W, H, '?s3=1&s4=1', fmt); const o = out[k] = {};
      if (st !== 'my') { fail.push(`${k}: never reached my throw (${st})`); await ctx.close(); continue; }
      await set(p, { a: 261, b: 301 }); let r = await read(p); o.mid = { bug: r.bug && [r.bug.t, r.bug.b].map(Math.round), pa: r.pa && Math.round(r.pa.b), pad: r.pad && Math.round(r.pad.b), board: Math.round(r.board.b), small: r.small, hint: r.hint, sig: r.sig, hdr: r.hdr, names: r.names, bmm: r.bmm };
      const bad = []; if (!r.hud2 || !r.css || !r.s4m || !r.bugOn) bad.push('hud bug not showing ' + JSON.stringify({ h: r.hud2, c: r.css, s: r.s4m, b: r.bugOn }));
      if (r.small.length) bad.push('type under 12 px: ' + r.small.join(' | '));
      if (inter(r.bug, r.board)) bad.push('bug overlaps the board'); if (inter(r.bug, r.pad)) bad.push('bug overlaps the pull pad ' + JSON.stringify([r.bug.t, r.pad.b])); if (inter(r.bug, r.pa)) bad.push('bug overlaps the pull area');
      if (r.bug && (Math.abs(r.bug.b - H) > 1.5 || r.bug.l < -.5 || r.bug.r > W + .5 || r.sig.ftB > H - 34 + 1)) bad.push('the dock does not fill to the foot, or its last line is in the 34 px inset: ' + JSON.stringify([r.bug, r.sig]));
      if (r.sig && !(r.sig.sc >= 60 && r.sig.sc >= r.sig.nm * 2)) bad.push('score not dominant ' + JSON.stringify(r.sig));
      if (r.sig && (r.sig.bugH !== (H < 700 ? 136 : 132) + 34 || r.sig.ft !== 32 || r.sig.row <= r.sig.row2 * 1.5)) bad.push('layout is not the one dock (132 or 136 plus the inset; a tall row for the thrower, a short one, a 32 px strip): ' + JSON.stringify(r.sig));
      if (r.hint) bad.push('hint shown on 261 (not finishable)'); if (r.sig) r.sig.nm = 0;   /* a long name steps down a size: not part of the layout */ if (!r.routesHidden) bad.push('routes sheet still showing'); if (r.gold.length && r.top !== 's4m-L6') bad.push('gold outside the Worlds trim ' + r.gold.slice(0, 3));
      if (fmt === 'pairs' && r.subs.some(t => /–/.test(t))) bad.push('pairs: dash placeholder in a stat line ' + r.subs.join(' | ')); if (r.strip && r.strip.clipped) bad.push('top strip clipped: ' + r.strip.t); if (r.btxClipped) bad.push('bug header text clipped (mid): ' + r.hdr);
      if (fmt === 'pairs' && (!r.boardsHidden || !/ & /.test(r.names.join('|')))) bad.push('pairs: board still showing or team names missing ' + JSON.stringify([r.boardsHidden, r.names]));
      if (fmt === 'money' && !/\$30/.test(r.hdr + r.bmm)) bad.push('money match: purse missing from the bug header ' + r.hdr + '|' + r.bmm);
      sigs[fmt] = r.sig && { ...r.sig, bug: undefined };
      await shot(p, `${fmt.replace('x', '')}_${W}`);
      // a finishable score: the hint shows a suggested route and one alternative that differs; 301 shows none
      await set(p, { a: 121, b: 301 }); r = await read(p); o.fin = { hint: r.hintTxt, alt: r.altTxt, hit: r.altHit, more: r.moreHit, strip: r.strip, small: r.small, bug: r.bug && [r.bug.t, r.bug.b].map(Math.round) };
      if (!r.hint || !/^out/i.test(r.hintTxt) || r.hintTxt.replace(/out|or/gi, '').trim().length < 4) bad.push('no checkout hint at 121 ' + r.hintTxt); if (!r.alt) bad.push('no alternative route at 121'); if (r.alt && !(r.altHit && r.altHit.centre && r.altHit.h >= 44 && r.altHit.w >= 44)) bad.push('alternative route target under 44 px (centre elementFromPoint extent): ' + JSON.stringify(r.altHit));
      if (!r.more || !(r.moreHit && r.moreHit.centre && r.moreHit.h >= 44 && r.moreHit.w >= 44)) bad.push('More routes control missing or under 44 px: ' + JSON.stringify([r.more, r.moreHit])); if (r.strip && r.strip.clipped) bad.push('top strip clipped: ' + r.strip.t);
      if (r.btxClipped) bad.push('bug header text clipped (fin): ' + r.hdr); if (r.alt && !r.altInside) bad.push('alternative route (.hlt) outside the bug at ' + W); if (r.hint && !r.hintInside) bad.push('hint outside the bug'); if (r.small.length) bad.push('type under 12 px with the hint: ' + r.small.join(' | ')); if (inter(r.bug, r.board) || inter(r.bug, r.pad)) bad.push('bug overlaps board or pad with the hint');
      if (r.bug && r.sig && r.sig.bugH !== sigs[fmt].bugH) bad.push('the hint changed the bug height ' + r.sig.bugH + ' vs ' + sigs[fmt].bugH);
      await shot(p, `checkout_${fmt.replace('x', '')}_${W}`);
      // More routes: a real tap opens the existing routes list, a second tap closes it; no score written
      { const b0 = await p.evaluate(() => JSON.stringify(S.p.map(q => [q.score, q.legs, q.darts, q.pts]))); const mx = await p.evaluate(() => { const k = document.querySelector('#s4bug .bmore').getBoundingClientRect(); return [k.left + k.width / 2, k.top + k.height / 2]; });
        await p.mouse.click(mx[0], mx[1]); await p.waitForTimeout(300); const o1 = await read(p); if (!o1.routesShown) bad.push('More routes did not show the routes list'); await shot(p, `routes_${fmt.replace('x', '')}_${W}`);
        const mx2 = await p.evaluate(() => { const k = document.querySelector('#s4bug .bmore').getBoundingClientRect(); return [k.left + k.width / 2, k.top + k.height / 2]; }); await p.mouse.click(mx2[0], mx2[1]); await p.waitForTimeout(300); const o2 = await read(p); if (o2.routesShown) bad.push('More routes did not close the routes list');
        if (b0 !== await p.evaluate(() => JSON.stringify(S.p.map(q => [q.score, q.legs, q.darts, q.pts])))) bad.push('More routes changed the score'); }
      // the alternative can be tapped to aim at it (existing aim call only), and that writes no score
      const before = await p.evaluate(() => JSON.stringify(S.p.map(q => [q.score, q.legs, q.darts, q.pts])));
      { const bx = await p.evaluate(() => { const k = document.querySelector('#s4bug .hlt').getBoundingClientRect(); return [k.left + k.width / 2, k.top + k.height / 2]; }); await p.mouse.click(bx[0], bx[1]); await p.waitForTimeout(300); } /* a real tap: the page ignores untrusted clicks */ const after = await p.evaluate(() => ({ s: JSON.stringify(S.p.map(q => [q.score, q.legs, q.darts, q.pts])), plan: S.plan && S.plan.join(' ') }));
      if (before !== after.s) bad.push('tapping the alternative changed the score'); if (!after.plan || after.plan.replace(/ /g, '') !== (r.altTxt.replace(/^or/i, '').replace(/\s+/g, ''))) bad.push('alternative tap did not set the plan: ' + after.plan + ' vs ' + r.altTxt);
      // sets present (sets night): header, alternative route and More routes stay inside the bug
      if (fmt === 'x501') { await p.evaluate(() => { S.s4 = S.s4 || {}; S.s4.sets = { toWin: 3, legs: 3, won: [1, 0], total: [1, 0], prev: [0, 0], setNo: 2, legInSet: 1, starter: 0, log: [] }; });
        await set(p, { a: 261, b: 301 }); r = await read(p); const setHdr = r.hdr; await set(p, { a: 121, b: 301 }); r = await read(p); r.hdr = setHdr; o.sets = { hdr: r.hdr, alt: r.altTxt, clipped: r.btxClipped, altInside: r.altInside };
        if (!/Set 2/.test(r.hdr)) bad.push('sets: header does not read Set 2 ' + r.hdr); if (r.btxClipped) bad.push('sets: bug header text clipped at ' + W + ': ' + r.hdr); if (r.alt && !r.altInside) bad.push('sets: .hlt outside the bug at ' + W);
        await p.evaluate(() => { S.s4.sets = null; }); }
      await set(p, { a: 301, b: 301 }); r = await read(p); if (r.hint) bad.push('hint shown on 301'); await set(p, { a: 261, b: 40, cur: 1 }); r = await read(p); o.opp = { hint: r.hintTxt }; if (fmt === 'x501' && !/needs 40/i.test(r.hintTxt)) bad.push('opponent on 40: no needs hint ' + r.hintTxt); if (inter(r.bug, r.board) || inter(r.bug, r.pad) || r.small.length) bad.push('opponent state: overlap or small type ' + r.small.join('|'));
      // rendering draws nothing into the game
      const st0 = await p.evaluate(() => JSON.stringify([S.p.map(q => [q.score, q.legs, q.darts, q.pts]), S.cur, S.visit.length])); await p.evaluate(() => TOPS_S4BUG.render()); const st1 = await p.evaluate(() => JSON.stringify([S.p.map(q => [q.score, q.legs, q.darts, q.pts]), S.cur, S.visit.length])); if (st0 !== st1) bad.push('render changed the game state');
      o.models = await models(p); if (p._pe.length) bad.push('page errors ' + p._pe.slice(0, 2).join(' | ')); if (bad.length) fail.push(`ON ${k}: ` + bad.join('; ')); await ctx.close();
    }
    const fm = Object.keys(sigs); for (const f of fm.slice(1)) if (JSON.stringify(sigs[f]) !== JSON.stringify(sigs[fm[0]])) fail.push(`${W}: ${f} layout differs from ${fm[0]}: ` + JSON.stringify(sigs[f]) + ' vs ' + JSON.stringify(sigs[fm[0]]));  // when several formats run in one go
  }
  await R.close(); console.log(JSON.stringify(out)); console.log('supabase requests attempted by the page and aborted:', R.hits.length);
  console.log(fail.length ? 'FAIL\n- ' + fail.join('\n- ') : 'PASS: s4-hud (flag off = src; hud=1: 12 px floor, no overlap with board or pad, one layout for 501, pairs and money, checkout hint only when finishable)'); process.exit(fail.length ? 1 : 0);
})().catch(e => { console.log('FAIL', e); process.exit(1); });
