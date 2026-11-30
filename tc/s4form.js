/* S4 Form / Level up screen (Experience, behind ?s4=1). Hayden's playtest 30 Nov: the old screen "needs a redesign making it much
   easier to understand". It said LEVEL UP then "No points to spend", showed five near-identical rows (two greyed 'Cap'), '+8' next to
   stats that weren't changing (that was what a point WOULD give), dashed boxes nobody explained, and jargon (chapter cap, promote to
   raise, lit this match, in form +2).

   This screen says only what is true, in plain words, from the game's own numbers (v09.js save.st2, TOPS_ST2_API):
   - ONE headline of what happened: a stat that caught fire this match and went up ("Scoring +1"), one that caught fire at its max
     ("Scoring on fire" + why it can't rise), points to spend ("1 stat point to spend"), or the point just spent ("Rhythm +8").
   - Points to spend: one row per stat that can still rise, each a bar to this level's max with the gain lit, a plain meaning, and the
     gain. Tap a stat, then confirm (a stray tap never spends a point). In form = "+2 extra", said in words.
   - Maxed stats fold into one line: "Scoring and Control are at the Regional Opens max (60). Move up to the DPNZ Tour to raise them."
   - The progress to the next stat point (the game's own level XP).
   - One button. The game's own button (#btnPerkLater) closes it, so the flow after (afterResult, showHub) is unchanged.
   How: the old screen still opens (all its bookkeeping: syncPts, the flags); this module replaces what it drew, wherever it opens
   (after a match, or Spend points on the Player tab). Spending calls the game's own spend(). */
(function () {
  'use strict';
  const FLAG = window.TOPS_LAUNCH ? !!TOPS_LAUNCH.s4 : (() => { try { const q = new URLSearchParams(location.search).get('s4'); if (q === '1' || q === '0') localStorage.setItem('tops_s4', q); return localStorage.getItem('tops_s4') === '1' || !!window.TOPS_S4BOOT; } catch (e) { return !!window.TOPS_S4BOOT; } })();
  if (!FLAG) return;
  const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const LOG = (e, d) => { try { window.TOPS_LOG && TOPS_LOG.log && TOPS_LOG.log(e, d); } catch (x) {} };
  const API = () => window.TOPS_ST2_API;
  const MEAN = { sc: 'Tighter groups on trebles and singles', fi: 'Tighter groups on doubles and the bull', ct: 'Less sway while you aim', rh: 'A bigger window for a perfect release', co: 'Pressure gets to you less' };
  const LVN = ['Pub', 'Club', 'Regional Opens', 'DPNZ Tour', 'Trans-Tasman', 'Tour Card', 'The Palace'];
  const lvName = t => { try { const L = window.TOPS_CIRCUIT && TOPS_CIRCUIT.LEVELS; if (L && L[t] && L[t].n) return L[t].n; } catch (e) {} return LVN[Math.max(0, Math.min(6, t | 0))]; };
  const THE = { 'Pub': 'the Pub', 'Club': 'the Club', 'Regional Opens': 'the Regional Opens', 'DPNZ Tour': 'the DPNZ Tour', 'Trans-Tasman': 'the Trans-Tasman', 'Tour Card': 'the Pro Tour', 'The Palace': 'the Palace' };
  const the = n => THE[n] || 'the ' + n;
  const tier = () => { try { return career().tier | 0; } catch (e) { return 0; } };
  const list = a => a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' and ' + a[a.length - 1];

  function model(litIds) {
    const A = API(), s = window.TOPS_st && TOPS_st(); if (!A || !s) return null;
    const cap = Math.min(85, A.capNow()), t = tier();
    const rows = A.STATS.map(x => { const v = s.v[x.id], maxed = v >= cap, fl = !!s.flame[x.id], g = maxed ? 0 : Math.min(cap - v, A.gainAt(v) + (fl ? 2 : 0));
      return { id: x.id, n: x.n, v, maxed, fl, g, base: maxed ? 0 : Math.min(cap - v, A.gainAt(v)), mean: MEAN[x.id] }; });
    let lit = []; try { lit = (litIds && S && S.formLit ? S.formLit : []).filter((f, i, a) => a.findIndex(y => y.id === f.id) === i); } catch (e) {}
    let lv = 1, xp = 0, need = 0; try { const v3 = window.c3State && c3State(); if (v3) { lv = v3.lv; xp = v3.xp; need = window.C3 && typeof C3.lvNeed === 'function' ? C3.lvNeed(v3.lv) : 0; } } catch (e) {}
    return { s, cap, t, rows, lit, bank: s.bank, canSpend: s.bank > 0 && rows.some(r => !r.maxed), lv, xp, need };
  }
  const bar = (r, cap, gain) => { const W = v => Math.max(0, Math.min(100, v / cap * 100)).toFixed(1);
    return `<div class="fm-bar" aria-hidden="true"><i class="now" style="width:${W(r.v)}%"></i>${gain ? `<i class="add" style="left:${W(r.v)}%;width:${(Math.min(gain, cap - r.v) / cap * 100).toFixed(1)}%"></i>` : ''}</div>`; };
  /* the picture: Now and After side by side, from the stat's own number (lower = worse): grouping on a treble or a double for scoring and
     finishing, the sway of the aim for control, the release window for rhythm, the heartbeat wobble for composure */
  function viz(id, a, b, cap) {
    const pane = (v, x, lab) => { const k = Math.max(0, Math.min(1, (100 - v) / 100));
      let g = '';
      if (id === 'sc' || id === 'fi') { const r = 4 + k * 13; g = `<rect x="${x + 6}" y="14" width="44" height="12" rx="2" fill="${id === 'sc' ? '#e1262d' : '#2fa35a'}" opacity=".5"/><circle cx="${x + 28}" cy="20" r="${r.toFixed(1)}" fill="rgba(243,215,122,.2)" stroke="#f3d77a" stroke-width="1.5"/><circle cx="${x + 28}" cy="20" r="1.6" fill="#fff"/>`; }
      else if (id === 'ct') { const A = 2 + k * 12; let d = `M${x + 4} 20`; for (let i = 1; i <= 8; i++) d += ` L${x + 4 + i * 6} ${(20 + (i % 2 ? -A : A)).toFixed(1)}`; g = `<path d="${d}" fill="none" stroke="#f3d77a" stroke-width="1.8" stroke-linejoin="round"/>`; }
      else if (id === 'rh') { const w = 6 + (1 - k) * 40; g = `<rect x="${x + 4}" y="16" width="48" height="8" rx="4" fill="rgba(255,255,255,.12)"/><rect x="${(x + 28 - w / 2).toFixed(1)}" y="16" width="${w.toFixed(1)}" height="8" rx="4" fill="#2fa35a"/><rect x="${x + 27}" y="12" width="2" height="16" fill="#fff"/>`; }
      else { const A = 2 + k * 11; g = `<path d="M${x + 4} 20 L${x + 16} 20 L${x + 21} ${(20 - A).toFixed(1)} L${x + 26} ${(20 + A).toFixed(1)} L${x + 31} 20 L${x + 52} 20" fill="none" stroke="#ff6b70" stroke-width="1.8" stroke-linejoin="round"/>`; }
      return g + `<text x="${x + 28}" y="38" text-anchor="middle" font-size="8" font-weight="800" letter-spacing=".1em" fill="#9a9da5">${lab}</text>`; };
    return `<svg class="fm-svg" viewBox="0 0 120 42" aria-hidden="true">${pane(a, 0, 'NOW')}${b > a ? `<path d="M57 20 l6 0 m-3 -3 l3 3 l-3 3" stroke="#9a9da5" stroke-width="1.4" fill="none"/>${pane(b, 64, 'AFTER')}` : ''}</svg>`; }
  function cappedLine(M) {
    const c = M.rows.filter(r => r.maxed).map(r => r.n); if (!c.length) return '';
    const here = lvName(M.t), next = M.t < 6 ? lvName(M.t + 1) : null, all = c.length === M.rows.length;
    const how = next ? `Move up to ${the(next)} to raise ${c.length > 1 || all ? 'them' : 'it'}.` : ((career() || {}).seasonN || 1) < 2 ? 'They go up to 85 next season.' : 'That is the top of the game.';
    return `<p class="fm-cap"><b>${esc(all ? 'Every stat' : list(c))}</b> ${all || c.length > 1 ? 'are' : 'is'} at ${esc(the(here))} max (${M.cap}). ${esc(how)}</p>`;
  }
  function nextPoint(M) { if (!M.need) return ''; const p = Math.max(0, Math.min(1, M.xp / M.need));
    return `<div class="fm-next"><span>Next stat point</span><div class="fm-bar thin" aria-hidden="true"><i class="now" style="width:${(p * 100).toFixed(1)}%"></i></div><em>${Math.round(p * 100)}%</em></div>`; }
  function head(kick, h, sub) { return `<div class="fm-head"><div class="fm-kick">${esc(kick)}</div><h2 class="fm-h">${h}</h2>${sub ? `<p class="fm-sub">${sub}</p>` : ''}</div>`; }

  const STATE = { sel: null, done: null, busy: false, log: [] };
  function render(why) {
    const P = document.getElementById('perk'), host = document.getElementById('perkCards'), btn = document.getElementById('btnPerkLater'); if (!P || !host || !btn) return;
    const litShown = !!host.querySelector('.st2lit') || STATE.lit; STATE.lit = litShown;
    const M = model(litShown); if (!M) return;
    P.classList.add('s4fm'); let html = '';
    const litUp = M.lit.filter(f => f.up), litMax = M.lit.filter(f => !f.up), N = id => M.rows.find(r => r.id === id);
    const fireX = M.lit.map(f => N(f.id)).filter(r => !r.maxed && r.fl && r.g > r.base);
    const fireLine = M.lit.length ? `<p class="fm-fire">🔥 <b>On fire this match:</b> ${esc(list(M.lit.map(f => N(f.id).n + (f.up ? ' +1' : ''))))}.${fireX.length ? ` Your next point in ${esc(list(fireX.map(r => r.n)))} adds ${fireX.length > 1 ? 'extra' : '+' + (fireX[0].g - fireX[0].base) + ' extra'}.` : ''}</p>` : '';
    if (M.canSpend || STATE.log.length) {   /* Producer 22:03 (Hayden: "much easier to understand"): one big header, a big card per stat with what a
         point does in plain words and a picture of it, ONE tap applies it, and every point can be undone until you leave this screen */
      const rows = M.rows.filter(r => !r.maxed || STATE.log.some(x => x.id === r.id));
      const got = id => STATE.log.filter(x => x.id === id).reduce((a, x) => a + x.g, 0);
      html = `<div class="fm-big"><span class="fm-kick">Level ${M.lv}</span>${M.bank ? `<b class="fm-n">${M.bank}</b><span class="fm-nl">stat point${M.bank > 1 ? 's' : ''} to spend</span>` : `<b class="fm-n done">✓</b><span class="fm-nl">All points spent</span>`}<span class="fm-hint">${M.bank ? 'Tap a stat to add a point. Lower stats gain more. You can undo until you leave.' : 'Change your mind? Undo before you leave.'}</span></div>` + fireLine
        + `<div class="fm-cards">${rows.map(r => { const g0 = got(r.id), can = M.bank > 0 && !r.maxed, gain = can ? r.g : 0;
            return `<div class="fm-card${g0 ? ' got' : ''}${can ? '' : ' off'}">
              <button type="button" class="fm-tap" data-fm="${r.id}"${can ? '' : ' disabled'} aria-label="${esc(`Add ${gain} to ${r.n}: ${r.mean}`)}">
                <div class="fm-ct"><b>${esc(r.n)}</b>${can ? `<span class="fm-g">+${gain}</span>` : r.maxed ? '<span class="fm-mx">Max here</span>' : ''}</div>
                <p class="fm-eff">${can ? `+${gain} = ` : ''}${esc(r.mean.charAt(0).toLowerCase() + r.mean.slice(1))}</p>
                <div class="fm-viz">${viz(r.id, r.v, r.v + gain, M.cap)}<span class="fm-vn">${r.v}${gain ? ` → <b>${r.v + gain}</b>` : ''}<small> / ${M.cap}</small></span></div>
                ${r.fl && r.g > r.base && can ? `<em class="fm-hot">🔥 +${r.g - r.base} extra, in form</em>` : ''}</button>
              ${g0 ? `<div class="fm-gotl"><span>Added +${g0}</span><button type="button" class="fm-undo" data-undo="${r.id}">Undo</button></div>` : ''}</div>`; }).join('')}</div>`
        + cappedLine(M) + (M.bank ? '' : nextPoint(M));
      btn.textContent = M.bank ? (STATE.log.length ? 'Done · save the rest' : 'Save for later') : 'Continue'; btn.dataset.fm = M.bank ? 'later' : 'go';
    } else {   // nothing to spend: what happened this match, and what's next
      let h, sub;
      if (litUp.length) { h = esc(list(litUp.map(f => N(f.id).n))) + ' <span class="up">+1</span>'; sub = `${litUp.length > 1 ? 'They' : 'It'} caught fire this match and went up a point.`;
        const fl = litUp.filter(f => !N(f.id).maxed).map(f => N(f.id).n); if (fl.length) sub += ` Your next stat point in ${esc(list(fl))} adds 2 extra.`; }
      else if (litMax.length) { h = esc(list(litMax.map(f => N(f.id).n))) + ' on fire'; sub = `Already at ${esc(the(lvName(M.t)))} max, so ${litMax.length > 1 ? 'they' : 'it'} can't rise until you move up.`;
        if (litMax.some(f => M.s.flame[f.id])) sub += ` The 2 extra is kept for your next point after you move up.`; }
      else if (M.bank > 0) { h = `${M.bank} point${M.bank > 1 ? 's' : ''} saved`; sub = 'Every stat is at this level\'s max. Saved points unlock when you move up.'; }
      else { h = 'Your stats'; sub = ''; }
      const show = M.rows.filter(r => !r.maxed);
      html = head(M.lit.length ? 'Form' : 'Level ' + M.lv, h, sub)
        + (show.length ? `<div class="fm-list">${show.map(r => { const lit = litUp.find(f => f.id === r.id); return `<div class="fm-row ro${lit ? ' hot' : ''}"><div class="fm-top"><b>${esc(r.n)}</b><span class="fm-num">${r.v}<small> / ${M.cap}</small></span>${lit ? '<span class="fm-g">+1</span>' : ''}</div>${bar(lit ? { v: r.v - 1 } : r, M.cap, lit ? 1 : 0)}</div>`; }).join('')}</div>` : '')
        + cappedLine(M) + nextPoint(M);
      btn.textContent = 'Continue'; btn.dataset.fm = 'go';
    }
    STATE.mine = true; host.innerHTML = html; STATE.mine = false;
    host.querySelectorAll('[data-fm]').forEach(b => b.onclick = () => apply(b.dataset.fm));
    host.querySelectorAll('[data-undo]').forEach(b => b.onclick = () => undo(b.dataset.undo));
    LOG('s4_form_view', { why, mode: STATE.done ? 'done' : M.canSpend ? 'spend' : 'form', lit: M.lit.map(f => f.id + (f.up ? '+' : '')), bank: M.bank });
  }
  function apply(id) {
    const A = API(), s = window.TOPS_st && TOPS_st(); if (!id || !A || !s || STATE.busy) return; STATE.busy = true;   // one tap, one point
    const from = s.v[id], fl = s.flame[id], g = A.spend(id);
    if (!g) { STATE.busy = false; render('nospend'); return; }
    try { typeof sfxLevel === 'function' && sfxLevel(); } catch (e) {} try { navigator.vibrate && save.haptics !== false && navigator.vibrate(12); } catch (e) {}
    STATE.log.push({ id, g, from, fl }); LOG('s4_form_spend', { id, from, g }); STATE.busy = false; render('spent');
  }
  // undo: exactly what the game's spend() changed (the stat, its in-form bonus, the point, the earned count), the last point on that stat
  function undo(id) { const s = window.TOPS_st && TOPS_st(); const i = STATE.log.map(x => x.id).lastIndexOf(id); if (!s || i < 0) return; const x = STATE.log.splice(i, 1)[0];
    s.v[id] = x.from; s.flame[id] = x.fl; s.bank++; s.earned = Math.max(0, (s.earned || 0) - 1); try { persist(); } catch (e) {} LOG('s4_form_undo', { id, g: x.g }); render('undo'); }
  // the game's own button: Save for later / Continue close as before; 'Spend next point' goes back to the list
  document.addEventListener('click', e => { const b = e.target && e.target.closest && e.target.closest('#btnPerkLater'); if (!b || !document.getElementById('perk').classList.contains('s4fm')) return;
    if (b.dataset.fm === 'more') { e.stopImmediatePropagation(); e.preventDefault(); STATE.done = null; render('more'); return; }
    reset(); }, true);
  function reset() { STATE.sel = null; STATE.done = null; STATE.lit = false; STATE.busy = false; STATE.log = []; const P = document.getElementById('perk'); if (P) P.classList.remove('s4fm'); }
  // wherever the old screen draws its stat list, draw this one instead
  function watch() { const host = document.getElementById('perkCards'); if (!host) return setTimeout(watch, 500);
    /* the game's showStatPick sets #perk's className after we draw (it wiped s4fm on the first view): while our cards are up, keep the class */
    { const P = document.getElementById('perk'); if (P) new MutationObserver(() => { if (host.querySelector('.fm-big, .fm-head, .fm-list') && !P.classList.contains('s4fm')) P.classList.add('s4fm'); }).observe(P, { attributes: true, attributeFilter: ['class'] }); }
    new MutationObserver(() => { if (STATE.mine) return; if (host.querySelector('.st2pick')) { STATE.sel = null; STATE.done = null; STATE.lit = false; STATE.log = []; try { render('open'); } catch (e) { console.warn('s4 form', e); } }
      else if (!host.querySelector('.fm-head')) { const P = document.getElementById('perk'); if (P) P.classList.remove('s4fm'); } }).observe(host, { childList: true }); }
  watch();
  window.TOPS_S4FORM = { render, model, reset, STATE, apply, undo };
})();
