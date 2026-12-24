/* S4 older screens, set 2 (Experience wip/s4/redesign/set2, ChatGPT 9.2): Match result, Creator, Level-up reward, Achievement tiers, built in
   by Engine behind the S4 test flag (?s4=1). The look only: every button is the game's own element and keeps its own handler, so data,
   actions and flows are unchanged.
   1 Match result (TOPS_RB.showResult): the venue win/loss art full-bleed with the event and round and a giant WON / LOST; the legs table in
     the match screen's score-bug style (the winner's legs cell white); Average / Checkout / third stat (NONE when there's nothing); prize and
     career XP (and Circuit points when the event is over); the level unlock with the game's own render (C3.rIco: the dart in your new flights,
     you in the new shirt); one red CONTINUE that says what's next. */
(function () {
  'use strict';
  const FLAG = window.TOPS_LAUNCH ? TOPS_LAUNCH.s4 : (() => { try { const q = new URLSearchParams(location.search).get('s4'); if (q === '1' || q === '0') localStorage.setItem('tops_s4', q); return localStorage.getItem('tops_s4') === '1' || !!window.TOPS_S4BOOT; } catch (e) { return !!window.TOPS_S4BOOT; } })();
  if (!FLAG) return;
  const $id = id => document.getElementById(id);
  const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const gS = () => { try { return typeof S !== 'undefined' ? S : null; } catch (e) { return null; } };

  /* ---------- 1 Match result ---------- */
  const avgOf = x => x && x.darts ? (x.pts / x.darts * 3).toFixed(1) : '0.0';
  const roundName = r => (window.TOPS_S3_ROUND ? TOPS_S3_ROUND(r) : r);
  // what the button leads to: the next round and where, or back to the Circuit; null when this isn't a Circuit match
  function nextLine(s) {
    if (!s || !s.s3) return null; const r = s.s3res || {}, E = window.TOPS_CIRCUIT;
    try { const c = career(), k = c && c.circuit; if (r.next && k && k.live && E) { const o = E.nextOpp(k), e = E.eventOf(k.live.id); if (o) return `${o.round === 'G' ? 'Next group match' : roundName(o.round) + ' next'}${e && e.where ? ' · ' + e.where : ''}`; } } catch (e) {}
    return r.done ? 'Event over · back to the Circuit' : 'Back to the Circuit';
  }
  function legsTable(s) {
    const me = s.p[0], op = s.p[1] || {}, z = s.s4 && s.s4.sets, won = !!s.won, col = z ? 'Sets' : 'Legs';
    const n = i => z ? ((z.won && z.won[i]) || 0) : ((s.p[i] && s.p[i].legs) || 0);
    const row = (p, i, w) => `<div class="s4rs-r${w ? ' w' : ''}"><span class="s4rs-mk">${w ? '<i></i>' : ''}</span><span class="s4rs-nm"><b>${esc(p.disp || p.name || (i ? 'Opponent' : 'You'))}</b><small>Avg ${avgOf(p)} · 180s ${p.t180 || 0}</small></span>${i ? '<span></span>' : `<span class="s4rs-lb">${col}</span>`}<span class="s4rs-n">${n(i)}</span></div>`;
    return `<div class="s4rs-bug" role="table" aria-label="${col}">${row(me, 0, won)}${row(op, 1, !won)}</div>`;
  }
  function reshapeResult(app) {
    const sc = app.querySelector('#rbMain .rb-scr'), s = gS(); if (!sc || sc.dataset.s4rs || !s || !s.p) return;
    sc.dataset.s4rs = '1'; sc.classList.add('s4rs-scr');
    const hero = sc.querySelector('.rbw-hero');
    if (hero) { const res = hero.querySelector('.rbw-res'); if (res) res.textContent = s.won ? 'WON' : 'LOST';
      // a loss at the pub: the loss art (the Kauri Arms, head in hand) in place of the darkened win photo; other levels keep theirs
      const im = hero.querySelector('.rb-im'); let t = 0; try { t = career().tier | 0; } catch (e) {}
      if (!s.won && t === 0 && im && !(window.TOPS_NOTOY && TOPS_NOTOY.on())) { let u = 'assets/rb/result_loss.jpg'; try { if (typeof window.TOPS_S3_IMG === 'function') u = TOPS_S3_IMG(u); } catch (e) {} im.style.backgroundImage = `url(${u})`; hero.classList.remove('rbw-dim'); hero.classList.add('s4rs-lossart'); }
      hero.insertAdjacentHTML('afterend', legsTable(s)); }
    // stat cells: the number first, the label under it, NONE when there's nothing
    sc.querySelectorAll('.rbw-t').forEach(t => { const b = t.querySelector('b'), sm = t.querySelector('small'); if (!b || !sm) return;
      const best = sm.querySelector('i'); if (best) { best.remove(); b.insertAdjacentHTML('beforeend', '<i class="s4rs-pb">Best</i>'); }
      if (/^[–-]?$/.test(b.textContent.trim())) { b.textContent = '–'; t.classList.add('s4rs-none'); }
      t.appendChild(sm); });
    // rewards: one figure per cell; the level goes in the XP label (the bar lives on the level-up screen)
    const xpB = sc.querySelector('#rbRXp'), xpS = xpB && xpB.parentNode.querySelector('small');
    if (xpB) { xpB.textContent = xpB.textContent.replace(/\s*XP$/, ''); try { const v = C3.V3(); if (xpS && v) xpS.textContent = `XP · Level ${v.lv}`; } catch (e) {} }
    sc.querySelectorAll('.rbw-cash,.rbw-xp').forEach(c => { const sm = c.querySelector('small'); if (sm) c.appendChild(sm); });
    // a round mid-event: the prize isn't nothing, it's not paid yet (ChatGPT r1 P2-1)
    const cashB = sc.querySelector('#rbRCash'), cashS = cashB && cashB.parentNode.querySelector('small');
    if (cashB && cashS && /paid at the end/i.test(cashS.textContent) && /^\+\$0$/.test(cashB.textContent.trim())) { cashB.textContent = 'Pending'; cashB.classList.add('s4rs-pend'); }
    const r3 = s.s3 && s.s3res, rw = sc.querySelector('.rbw-rw');
    if (rw && r3 && r3.done && r3.pts) rw.insertAdjacentHTML('beforeend', `<div class="s4rs-pts"><b class="rb-num">+${r3.pts}</b><small>Circuit points</small></div>`);
    // the level unlock: the game's own render of the thing you unlocked
    const uc = sc.querySelector('#rbRUnl');
    if (uc) { uc.classList.add('s4rs-unl'); const usm = uc.querySelector('small'), m = /Level (\d+)/.exec((usm || {}).textContent || ''); let ic = '';
      // '+2 more' easy to miss: brighter (ChatGPT r1 P2-4; 'more rewards' wrapped at 360, so the count alone)
      if (usm) { const mm = /^(.*?)\s*·\s*\+(\d+) more$/.exec(usm.textContent.trim()); if (mm) usm.innerHTML = `${esc(mm[1])} <span class="s4rs-more">· +${mm[2]} more</span>`; }
      try { if (m && window.C3 && C3.rewardAt && C3.rIco) ic = C3.rIco(C3.rewardAt(+m[1])); } catch (e) {}
      uc.insertAdjacentHTML('afterbegin', `<span class="s4rs-ic">${ic}</span>`); if (ic) uc.classList.add('s4rs-has'); }
    // the quieter cards: a thumbnail; the next dart is the game's own render of that barrel with your flights
    sc.querySelectorAll('.rbw-uc.rbw-sec').forEach(c => { c.classList.add('s4rs-sec'); let th = '';
      if (/^Next dart$/i.test(((c.querySelector('small') || {}).textContent || '').trim())) try { const nm = ((c.querySelector('b') || {}).textContent || '').trim();
        const bx = BARRELS.find(x => x.n.replace(/ \d+g$/, '').replace(new RegExp('^' + x.brand + ' '), '') === nm);
        const src = bx && V.dartShot ? V.dartShot(save.flight, Object.assign({}, setupParts(), { barrel: bx })) : ''; if (src) th = `<img src="${src}" alt="">`; } catch (e) {}
      c.insertAdjacentHTML('afterbegin', `<span class="s4rs-th${th ? ' s4rs-dart' : ''}">${th}</span>`);
      // a dart you can already afford isn't 'next' (ChatGPT r1 P2-5)
      const k = c.querySelector('small'), sp = c.querySelector('.rbw-x span'); if (k && sp && /^Next dart$/i.test(k.textContent.trim()) && /buy it now/i.test(sp.textContent)) k.textContent = 'Now available'; });
    // a Circuit match: the round line goes into the button (the points, when the event is over, are a reward cell)
    const nl = nextLine(s), row = sc.querySelector('.rbw-row'); if (nl && row && !sc.querySelector('.s3-rp')) row.hidden = true;
    const go = sc.querySelector('#rbRGo'); if (go && nl && !go.querySelector('small')) go.insertAdjacentHTML('beforeend', `<small>${esc(nl)}</small>`);
    const pin = sc.querySelector('.rbw-pin'); if (pin) pin.insertAdjacentHTML('beforebegin', '<div class="s4rs-sp"></div>');
    sc.scrollTop = 0;
  }
  function onMain() {
    const app = $id('rbApp'); if (!app) return; const on = app.classList.contains('rb-resmode');
    app.classList.toggle('s4rs', on); document.body.classList.toggle('s4rs-on', on);
    if (on) try { reshapeResult(app); } catch (e) { console.warn('s4 set2 result', e); }
  }
  // #rbApp is made the first time the hub opens; its #rbMain is replaced on every render, the Result included (nothing here runs while throwing)
  function hook() {
    const main = $id('rbMain'), app = $id('rbApp'); if (!main || !app) return false;
    new MutationObserver(onMain).observe(main, { childList: true });
    new MutationObserver(() => { if (!app.classList.contains('rb-resmode') && app.classList.contains('s4rs')) { app.classList.remove('s4rs'); document.body.classList.remove('s4rs-on'); } }).observe(app, { attributes: true, attributeFilter: ['class'] });
    onMain(); return true;
  }
  if (!hook()) { const bo = new MutationObserver(() => { if (hook()) bo.disconnect(); }); const go = () => bo.observe(document.body, { childList: true }); if (document.body) go(); else document.addEventListener('DOMContentLoaded', () => { if (!hook()) go(); }); }

  /* ---------- 2 Creator (#creator, showCreator) ----------
     The stage: the pub walkway art with the player's own render (V.heroShot, the Locker's figure) framed whole with headroom: the render's
     highest opaque row is measured once per look and placed 56 px below the stage top, so a cap, bun or quiff is never cut (the live 3D
     preview cropped the head). Header kicker and venue, a close button only when editing (the game's own Back). The base and your name at
     the bottom left: the name IS the game's own #cName field, moved here (its own input handler keeps the preview in step).
     The form: one segmented control (the game's #cxSteps, sticky under the stage); the Season 3 creator's own controls restyled (bases,
     swatches, chips; the selection white, red only on the main button); the Game tab adds your starter darts (looks only) over the double
     grid. That's me (sticky, tc/s4ftp.js) carries a summary line. Everything here is CSS on the game's elements plus a few added read-only
     pieces, refreshed when the creator changes (one observer, only while the creator is open). */
  const crBase = () => { try { const v = save.vlook || {}; return (window.TOPS_S3_BASES || []).find(b => b.id === v.base) || null; } catch (e) { return null; } };
  const crName = () => { const i = $id('cName'); return ((i && i.value) || '').trim() || (save && save.name) || 'You'; };
  const crPressed = lab => { const f = [...document.querySelectorAll('#s3Cre .field')].find(x => ((x.querySelector('.label') || {}).textContent || '').trim() === lab); const b = f && f.querySelector('[aria-pressed="true"]'); return b ? b.textContent.trim() : ''; };
  const crTop = {};   // render url -> [top, bottom, w/h] of its opaque pixels
  const crMeasure = (u, done) => { if (crTop[u]) return done(crTop[u]); const im = new Image(); im.onload = () => { let top = 0, bot = 1; const ar = im.width / im.height || .8;
      try { const w = 120, h = Math.round(120 / ar), c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); g.drawImage(im, 0, 0, w, h); const d = g.getImageData(0, 0, w, h).data;
        const row = y => { for (let x = 0; x < w; x++) if (d[(y * w + x) * 4 + 3] > 24) return true; return false; };
        for (let y = 0; y < h; y++) if (row(y)) { top = y / h; break; } for (let y = h - 1; y >= 0; y--) if (row(y)) { bot = (y + 1) / h; break; } } catch (e) {}
      crTop[u] = [top, bot, ar]; done(crTop[u]); }; im.onerror = () => done([0, 1, .8]); im.src = u; };
  const CR_HEAD = 56, CR_FIG = 300;   // px from the stage top to the highest point; px of figure from there down (past the stage bottom: waist-up)
  let crT = 0, crTry = 0, crMO = null;
  /* The figure is a still: the game's own player render (V.heroShot, as the Locker), taken with the 3D preview off (the preview's lighting
     darkens the render; the stage covers the 3D anyway). The live preview framed the box head-to-waist and cut a tall head (Mia's bun,
     a cap); a still can be measured, so every look gets the same headroom. */
  function crFigure() {
    const fig = $id('s4crFig'); if (!fig) return; let u = '';
    try { V.preview(false); } catch (e) {}
    /* creator v2: no vinyl stand-in while the chosen Tripo model is still loading (it would be drawn, then swapped) */
    /* the look has a studio still of every player: it is there at once, whatever name is in the field (a typed 'Lee' used to fetch Lee, so the figure never changed and the red button stayed off for 18 s) */
    if (window.TOPS_LOOK && window.__s4cr2) try { const A = window.TOPS_CASTART, k = window.TOPS_TRME && TOPS_TRME(); if (A && k && A.has(k, 'hero')) { u = A.me('hero') || A.url(k, 'hero'); if (window.TOPS_LOADCHAR && !(window.TOPS_RIGS && TOPS_RIGS().ids.includes(k))) TOPS_LOADCHAR(k); } } catch (e) {}
    let hold = false; if (!u && window.__s4cr2 && window.TOPS_TRME && window.TOPS_RIGS) { try { const k = TOPS_TRME(); if (k && crTry < 20 && !TOPS_RIGS().ids.includes(k)) { hold = true; window.TOPS_LOADCHAR && TOPS_LOADCHAR(k); } } catch (e) {} }
    if (!u && !hold) try { let tier = 0; try { tier = (career() && career().tier) | 0; } catch (e) {} u = V.heroShot(save.look, crName(), tier, window.__s4cr2 ? { stand: true, flight: save.flight || '' } : save.flight) || ''; } catch (e) { u = ''; }
    if (!u) { if (crTry++ < (window.__s4cr2 ? 90 : 20)) { clearTimeout(crFigure.t); crFigure.t = setTimeout(crFigure, 400); } return; } crTry = 0;
    const sh2 = window.__s4cr2 ? fig.clientHeight : 0, key2 = u + '|' + sh2;
    if (fig.dataset.u === key2) return; fig.dataset.u = key2;
    /* creator v2 (10 Dec, Director's framing): the stage fills the screen above the picks; waist up, head 16 px under the top edge area */
    const hd2 = window.__s4cr2 ? 92 : CR_HEAD, figPx = sh2 > 120 ? sh2 - hd2 + 4 : CR_FIG;/* the render is already waist up: its feet-end is the stage's bottom edge */
    crMeasure(u, m => { if (fig.dataset.u !== key2) return; const H = Math.round(figPx / Math.max(.2, m[1] - m[0])); const img = fig.querySelector('img');
      img.style.height = H + 'px'; img.style.width = Math.round(H * m[2]) + 'px'; img.style.top = Math.round(hd2 - m[0] * H) + 'px'; img.src = u; fig.classList.add('on'); });
  }
  // the name field is as wide as the name, so the pencil sits right after it (Bebas: about .46 em a letter)
  function crFit() { const ni = $id('cName'); if (!ni || !ni.dataset.s4) return; const w = `${(Math.max(2, (ni.value || ni.placeholder || '').length) * .47 + .25).toFixed(2)}em`; if (ni.style.width !== w) ni.style.width = w; }
  function crSum() {
    // That's me: who, and the one choice that matters on this tab
    const b = crBase(), go = $id('btnCreate'), tab = ((document.querySelector('#cxSteps [aria-pressed="true"]') || {}).dataset || {}).s || 'look';
    let sum = crName(); if (tab === 'game') { const d = document.querySelector('#prefDbl [aria-pressed="true"]'); if (d) sum += ` · prefers ${d.textContent.trim().replace(/^Bull$/, 'the bull')}`; }
    else { if (b) sum += ` · ${b.name} look`; const bu = crPressed('Build'); if (bu) sum += ` · ${bu} build`; }
    if (go && go.dataset.sum !== sum) go.dataset.sum = sum;
  }
  function crUpdate() {
    const cr = $id('creator'); if (!cr || cr.hidden || !cr.classList.contains('s4cr')) return;
    const b = crBase(), bl = $id('s4crBase'), t = b ? `${b.name} · ${b.tag}` : ''; if (bl && bl.textContent !== t) bl.textContent = t;
    crFit();
    // the game tab: your starter darts, looks only
    // your darts as the game draws them, in your flight colour: a card on the Game tab, a bigger preview on the Darts tab
    { let br = null; try { br = barrel(); } catch (e) {} const k = br ? br.id + '|' + save.flight : '';
      [$id('s4crDart'), $id('s4crDprev')].forEach(dc => { if (!dc || !br || dc.dataset.k === k) return; dc.dataset.k = k; let im = '';
        try { im = V.dartShot ? V.dartShot(save.flight, Object.assign({}, setupParts(), { barrel: br })) : ''; } catch (e) {}
        const wt = (/\d+g/.exec(br.n) || [''])[0], nm = br.n.replace(/ \d+g$/, '');
        dc.innerHTML = `<span class="s4cr-dim">${im ? `<img src="${im}" alt="">` : ''}</span><span><b>${esc(nm)}</b><small>${esc([wt, br.s].filter(Boolean).join(' · '))}</small></span>`; }); }
    crSum();
    clearTimeout(crT); crT = setTimeout(crFigure, 60);
  }
  function crShape() {
    const cr = $id('creator'); if (!cr) return; cr.classList.add('s4cr');
    const st = cr.querySelector('.cx-stage'); if (!st) return;
    if (!$id('s4crFig')) {
      const venue = ((cr.querySelector('.rx-kicker') || {}).textContent || 'The Kauri Arms').split('·')[0].trim();
      st.insertAdjacentHTML('afterbegin', `<div class="s4cr-art" style="background-image:url(${asset('s3/plates/pub_walk.webp')})"></div><div class="s4cr-fig" id="s4crFig"><img alt=""></div><div class="s4cr-shade"></div>
        <div class="s4cr-hd"><div><span class="s4cr-k" id="s4crKick"></span><h1 id="s4crVen">${esc(venue)}</h1></div><button type="button" class="s4cr-x" id="s4crX" aria-label="Close">${'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>'}</button></div>
        <div class="s4cr-nm"><small id="s4crBase"></small><label class="s4cr-nf" id="s4crNf"><span class="s4cr-pen" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M4 20l4-1 11-11-3-3L5 16z"/><path d="M14 6l3 3"/></svg></span></label></div>`);
      $id('s4crX').onclick = () => { const bk = $id('btnCreatorBack'); if (bk && !bk.hidden) bk.click(); };
    }
    // the name field lives on the stage (moved, so its own handlers stay)
    const nf = $id('s4crNf'), ni = $id('cName'); if (nf && ni && ni.parentNode !== nf) { const old = ni.closest('.field'); nf.insertBefore(ni, nf.firstChild); if (old) old.classList.add('s4cr-gone'); ni.setAttribute('aria-label', 'Your name'); ni.setAttribute('enterkeyhint', 'done'); ni.placeholder = 'Your name'; }
    const k = $id('s4crKick'); if (k) k.textContent = (($id('cxTitle') || {}).textContent || 'Create your player');
    const bk = $id('btnCreatorBack'); const x = $id('s4crX'); if (x) x.hidden = !bk || bk.hidden;
    // game tab: the starter darts card over the double grid, and the rule line in the new words
    const gs = cr.querySelector('.cx-sec[data-s="game"]'); if (gs && !$id('s4crDart')) { gs.insertAdjacentHTML('afterbegin', `<div class="s4cr-lab"><span>Starter darts</span><em>Looks only</em></div><div class="s4cr-dart" id="s4crDart"></div>`);
      const dl = gs.querySelector('#prefDbl'), f = dl && dl.closest('.field'); if (f) { const l = f.querySelector('.label'); if (l) l.innerHTML = 'Preferred double<em>Routes favour it</em>'; } }
    // darts tab: a preview of your darts over the list, and the flights called what they are
    const ds = cr.querySelector('.cx-sec[data-s="darts"]'); if (ds && !$id('s4crDprev')) { ds.insertAdjacentHTML('afterbegin', `<div class="s4cr-lab"><span>Your darts</span><em>Looks only</em></div><div class="s4cr-dart s4cr-dprev" id="s4crDprev"></div>`);
      const fl = ds.querySelector('#swFlight'), ff = fl && fl.closest('.field'), fll = ff && ff.querySelector('.label'); if (fll) fll.textContent = 'Flight colour'; const bl = ds.querySelector('#cBarrels'), bf = bl && bl.closest('.field'), bfl = bf && bf.querySelector('.label'); if (bfl) bfl.textContent = 'Owned darts'; }
    const help = gs && gs.querySelector('.help'); if (help && !help.dataset.s4) { help.dataset.s4 = 1; help.textContent = 'Checkout routes favour your double when they can. You can still pick any route from the scoreboard during a match.'; if (gs.lastElementChild !== help) gs.appendChild(help); }
    if (!crMO) { crMO = new MutationObserver(() => { clearTimeout(crMO.t); crMO.t = setTimeout(crUpdate, 80); }); crMO.observe(cr, { childList: true, subtree: true, attributes: true, attributeFilter: ['aria-pressed', 'hidden'] }); }
    const ni2 = $id('cName'); if (ni2 && !ni2.dataset.s4) { ni2.dataset.s4 = 1; ni2.addEventListener('input', () => { crFit(); crSum(); clearTimeout(crMO.t); crMO.t = setTimeout(crUpdate, 450); }); }
    crTry = 0; crUpdate();
  }
  const asset = p => { const h = (window.TOPS_S3V || {})[p]; return p + (h ? '?v=' + h : ''); };
  function hookCreator() {
    if (typeof window.showCreator !== 'function' || window.showCreator.__s4cr) return !!(window.showCreator && window.showCreator.__s4cr);
    const orig = window.showCreator; const w = function () { const r = orig.apply(this, arguments); try { crShape(); } catch (e) { console.warn('s4 set2 creator', e); } return r; };
    w.__s4cr = 1; window.showCreator = w; return true;
  }
  if (!hookCreator()) { let n = 0; const iv = setInterval(() => { if (hookCreator() || ++n > 40) clearInterval(iv); }, 250); }
  document.addEventListener('tops-avatars', () => { const cr = $id('creator'); if (cr && !cr.hidden && cr.classList.contains('s4cr')) { crTry = 0; crFigure(); } });

  /* ---------- 4 Achievement tiers (TC_API.tiersView, opened from Locker) ----------
     The game's own sheet (.tc-sheet.tc-tiers, its own close button) with new contents drawn from the same data (TC_DATA.TIERS and the
     card state's tiers/stats): bronze, silver and gold totals as medal chips, the card-pick line, then a two-column grid of cards with the
     Vinyl medal art (grey until there's progress), the name, the next requirement, three B/S/G pips (earned ones in their metal, the
     current one filling) and n / target. Read-only, like the list it replaces. */
  const TR_ART = { tier180: 'b180', tierton: 'tonout', tier140: 'b170', tierbull: 'bull', tierperf: 'comeback', tierleg: 'nine', tierwin: 'promo', tier26: 'bounce' };
  const TR_MET = ['bronze', 'silver', 'gold'];
  function tiersShape(sh) {
    if (!sh || sh.dataset.s4tr) return; const D = window.TC_DATA; let t = null; try { t = TC_API.st(); } catch (e) {} if (!D || !D.TIERS || !t) return;
    const inn = sh.querySelector('.tc-sh-in'); if (!inn) return; sh.dataset.s4tr = 1; sh.classList.add('s4tr');
    const rows = D.TIERS.map(T => { const lv = Math.max(0, Math.min(3, (t.tiers || {})[T.id] || 0)), n = (t.stats || {})[T.stat] || 0, nxt = T.lv[Math.min(2, lv)], done = lv >= 3; return { T, lv, n, nxt, done }; });
    const tot = [1, 2, 3].map(k => rows.filter(r => r.lv >= k).length);
    const card = r => { const p = r.done ? 1 : Math.max(0, Math.min(1, r.n / r.nxt)), live = r.lv > 0 || r.n > 0, art = TR_ART[r.T.id];
      const pips = [0, 1, 2].map(i => i < r.lv ? `<i class="on m-${TR_MET[i]}"></i>` : i === r.lv ? `<i class="cur m-${TR_MET[i]}" style="--p:${(p * 100).toFixed(1)}%"></i>` : '<i></i>').join('');
      return `<div class="s4tr-c${r.done ? ' done' : ''}"><div class="s4tr-top"><span class="s4tr-em${live ? '' : ' off'}"${art ? ` style="background-image:url(assets/ui/bd_${art}.webp)"` : ''}></span><div><b>${esc(r.T.n)}</b><small>${r.done ? 'All three tiers' : `${esc(D.TIER_NAMES[r.lv])} · ${esc(r.T.d(r.nxt))}`}</small></div></div>`
        + `<div class="s4tr-pips" role="img" aria-label="${r.lv} of 3 tiers">${pips}</div><div class="s4tr-pl" aria-hidden="true"><span>B</span><span>S</span><span>G</span></div><div class="s4tr-ct"><span${r.n > 0 ? ' class="go"' : ''}><b>${r.n}</b>${r.done ? '' : ` / ${r.nxt}`}</span></div></div>`; };
    inn.innerHTML = `<div class="s4tr-hd"><span class="s4tr-k">Achievements</span><h2>Tiers</h2></div>`
      + `<div class="s4tr-sum">${TR_MET.map((m, i) => `<div><span class="s4tr-med m-${m}"></span><b>${tot[i]}</b><small>${m}</small></div>`).join('')}</div>`
      + `<div class="s4tr-line">Every tier earns a card pick</div><div class="s4tr-g">${rows.map(card).join('')}</div>`;
  }
  new MutationObserver(ms => { for (const m of ms) for (const n of m.addedNodes) if (n.nodeType === 1 && n.classList && n.classList.contains('tc-tiers')) { try { tiersShape(n); } catch (e) { console.warn('s4 set2 tiers', e); } } })
    .observe(document.body || document.documentElement, { childList: true });

  window.TOPS_S4SET2 = { reshapeResult: () => { const a = $id('rbApp'); if (a) reshapeResult(a); }, creator: () => crShape(), tiers: () => tiersShape(document.querySelector('.tc-sheet.tc-tiers')) };
})();
