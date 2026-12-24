/* TOPS S4 · WIN AND MILESTONE MOMENTS (Experience, doc 154 M9). Behind the loop flag (?bench=1 / tops_bench) like s4loop.js; with the flag off this file installs nothing.
   Three tiers from Career's model (TOPS_RWTIERS timings, Director's tier art in s4/reward/tiers, real trophy renders in assets/cards):
     micro  0.6 to 0.9 s  corner toast, no blocking                         TOPS_MOM.show('micro',  { title, sub })
     medium 2 to 2.8 s    plate over the room, taps pass after it           TOPS_MOM.show('medium', { kicker, big, line })
     major  5 to 9 s      full screen, skippable after 2 s, gold allowed    TOPS_MOM.show('major',  { kicker, title, line, img })
   Hooks (real): 'Title won' (core.js trophy toast) becomes the major trophy moment. Level-ups are NOT intercepted: Season 4's level-up (s4lvup.js) carries the rewards, picks and stat
   points, so it stays the one level-up screen; the medium plate is offered to it as an API only. Presentation only: nothing here grants, prices or stores anything. */
(function () {
  'use strict';
  let on = false; try { on = /[?&]bench=1/.test(location.search) || localStorage.getItem('tops_bench') === '1'; } catch (e) {}
  if (!on) return;
  const DIR = 's4/reward/tiers/', esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const RM = () => { try { return matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { return false; } };
  let cur = null;
  function host() { let h = document.getElementById('s4mom'); if (!h) { h = document.createElement('div'); h.id = 's4mom'; document.body.appendChild(h); } return h; }
  function end(el, skipped) { if (!el || el.dataset.gone) return; el.dataset.gone = '1'; el.classList.add('out'); setTimeout(() => { el.remove(); if (cur === el) cur = null; }, 320); try { window.TOPS_LOG && TOPS_LOG.log && TOPS_LOG.log('mom_end', { tier: el.dataset.tier, skipped: !!skipped }); } catch (e) {} }
  function micro(d) {
    const el = document.createElement('div'); el.className = 's4m-micro'; el.dataset.tier = 'micro'; el.setAttribute('role', 'status');
    el.innerHTML = `<img alt="" src="${DIR}micro_toast_green@2x.png"><b>${esc(d.title)}</b>${d.sub ? `<small>${esc(d.sub)}</small>` : ''}`;
    host().appendChild(el); setTimeout(() => end(el), 800); return el; }
  function medium(d) {
    const el = document.createElement('div'); el.className = 's4m-med'; el.dataset.tier = 'medium'; el.setAttribute('role', 'status');
    const v5 = document.documentElement.classList.contains('s4scene'); if (v5) el.classList.add('v5');
    el.innerHTML = `<div class="pl">${v5 ? '<img class="fg" alt="" src="s3/town/art/home/s4char/C_pump.webp">' : `<img alt="" src="${DIR}medium_plate_blank@2x.png">`}<div class="tx"><small>${esc(d.kicker || '')}</small><b>${esc(d.big)}</b>${d.line ? `<span>${esc(d.line)}</span>` : ''}</div></div>`;
    host().appendChild(el); setTimeout(() => end(el), 2400); return el; }
  function major(d) {
    if (cur) end(cur, true);
    const el = document.createElement('div'); el.className = 's4m-maj' + (RM() ? ' rm' : ''); el.dataset.tier = 'major'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-label', d.title || 'Trophy');
    let cf = ''; if (!RM()) for (let i = 0; i < 26; i++) { const sx = (i % 4) * 48, sy = (i % 3) * 48, x = (i * 37) % 100, dl = ((i * 53) % 18) / 10, du = 2.6 + ((i * 29) % 16) / 10; cf += `<i style="left:${x}%;background-position:-${sx}px -${sy}px;animation-delay:${dl}s;animation-duration:${du}s"></i>`; }
    el.innerHTML = `<div class="cf" aria-hidden="true">${cf}</div>
      <div class="st"><small class="k">${esc(d.kicker || 'Title won')}</small>
        <div class="cup">${d.img ? `<img alt="" src="${esc(d.img)}">` : `<img alt="" src="${DIR}cup_3_gold_reveal@2x.png">`}</div>
        <div class="bn"><img alt="" src="${DIR}major_banner_v2@2x.png"><div class="tx"><b>${esc(d.title)}</b></div></div>
        <p class="ln">${esc(d.line || '')}</p></div>
      <footer><button type="button" class="go">Put it in the cabinet</button><button type="button" class="sk" hidden>Skip</button></footer>`;
    host().appendChild(el); cur = el;
    const go = el.querySelector('.go'), sk = el.querySelector('.sk');
    go.onclick = () => { end(el); try { d.onDone && d.onDone(); } catch (e) {} };
    sk.onclick = () => end(el, true);
    setTimeout(() => { if (!el.dataset.gone) sk.hidden = false; }, RM() ? 0 : 2000);
    setTimeout(() => end(el), RM() ? 5000 : 7500);
    return el; }
  /* level-up lead-in: a plate, then s4lvup's own screen (rewards, picks, stat points) runs unchanged. Milestone levels (every 5th) keep s4lvup's own gold screen, no plate. Returns true if it took over. */
  function lead(from, v, go) {
    const lv = v && v.lv | 0, f = from && from.lv | 0; if (!lv || lv <= f) return false;
    for (let L = f + 1; L <= lv; L++) if (L % 5 === 0) return false;
    let line = ''; try { const ev = window.TOPS_EVENTS && TOPS_EVENTS.recent ? TOPS_EVENTS.recent(12).filter(e => e.name === 'tops-levelup').pop() : null; const r = ev && ev.detail && ev.detail.rewards && ev.detail.rewards.find(x => x && x.n); if (r) line = r.n; } catch (e) {}
    medium({ kicker: lv - f > 1 ? 'Levels +' + (lv - f) : 'Level up', big: String(lv), line });
    setTimeout(go, RM() ? 600 : 1700); return true; }
  const show = (t, d) => (t === 'micro' ? micro : t === 'medium' ? medium : major)(d || {});
  window.TOPS_MOM = { show, micro, medium, major, lead };
  /* real hook: core.js raises a 'Title won' toast when a season is won; replace it with the major moment, using the cabinet's own record */
  new MutationObserver(ms => ms.forEach(m => m.addedNodes.forEach(n => {
    try {
      if (n.nodeType !== 1 || !n.classList || !n.classList.contains('ach-t')) return;
      const k = n.querySelector('small'), b = n.querySelector('b + span, div > b'); if (!k || !/title won/i.test(k.textContent)) return;
      const api = window.TC_API, D = api && api.D, st = api && api.st && api.st(), name = (n.querySelector('div > b') || {}).textContent || '';
      const T = D && D.TROPHIES.find(x => x.n === name), rec = st && T && (st.troph.find(x => x.id === T.id) || { wins: [] }), w = rec && rec.wins[rec.wins.length - 1];
      n.remove();
      major({ kicker: 'Title won', title: name, line: w ? [w.opp ? 'Final v ' + w.opp : '', w.score, w.venue].filter(Boolean).join(' · ') : 'A new trophy for the cabinet', img: T ? (window.TOPS_PROPS && TOPS_PROPS.url('trophies', T.img)) || 'assets/cards/' + T.img + '.webp' : null });
    } catch (e) {}
  }))).observe(document.body, { childList: true, subtree: true });
})();
