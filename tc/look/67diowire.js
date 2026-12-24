/* TOPS LOOK · 67 the miniatures, wired in (branch look-diorama). 66diorama.js is the object; this is where the game meets it.
   1. A title: when the final is won and the result screen is up, the reveal plays over it, once. If tc/look/60moments.js runs the result screen it calls TOPS_DIORAMA.reveal itself and this stands back.
   2. Going up a level: the next venue's set comes down on its cords (same rule: 60moments first).
   3. The shelf: Locker > Trophies lists every title as its set; tap one to hold it. Titles come from the Circuit's own history. What the history does not keep (who you beat, the score, the shirt) is remembered
      on this phone under 'tops_dio' (40 newest); without it the plate simply says less. No save, score, price or draw is written.
   4. The pictures of a venue start loading when its final starts. */
(function () {
  if (!window.TOPS_LOOK || !window.TOPS_DIORAMA) return; const D = window.TOPS_DIORAMA, DE = document.documentElement, $id = id => document.getElementById(id), LS = 'tops_dio';
  const G = () => { try { return typeof S !== 'undefined' ? S : null; } catch (e) { return null; } }, sv = () => { try { return save || {}; } catch (e) { return {}; } }, cc = () => { try { return career().circuit; } catch (e) { return null; } }, esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const err = (w, e) => { (window.TOPS_LIT_ERR = window.TOPS_LIT_ERR || []).push('diowire ' + w + ': ' + (e && e.message || e)); };
  let KEEP = {}; try { KEEP = JSON.parse(localStorage.getItem(LS) || '{}') || {}; } catch (e) {}
  const put = r => { KEEP[r.id] = { v: r.venue, e: r.event, s: r.score, d: r.date, p: r.player, o: r.opponent, f: r.figure || (window.TOPS_TRME && TOPS_TRME()) || '', l: r.look || null, t: Date.now() }; const k = Object.keys(KEEP).sort((a, b) => KEEP[b].t - KEEP[a].t); k.slice(40).forEach(x => delete KEEP[x]); try { localStorage.setItem(LS, JSON.stringify(KEEP)); } catch (e) {} };
  /* the id the history gives a title: event @ week. The record is pushed before the result shows, so the newest win of that event is this one */
  const idOf = ev => { const k = cc(), h = k && (k.history || []).filter(x => x && x.id === ev && x.fin === 'W').pop(); return h ? h.id + '@w' + h.week : null; };
  const back = r => { const m = KEEP[r.id]; return m ? Object.assign(r, { score: m.s || r.score, date: m.d || r.date, opponent: m.o || r.opponent, player: m.p || r.player, figure: m.f || '', look: m.l || null }) : r; };
  const w0 = D.wins; D.wins = () => w0().map(back); D.source = id => D.wins().find(r => r.id === id) || null;
  /* every reveal is kept, whoever asked for it */
  const rv = D.reveal; D.reveal = o => { o = Object.assign({}, o || {}); const id = o.eventId && idOf(o.eventId); if (id && !o.id) o.id = id; if (!o.look && (!o.figure || typeof o.figure !== 'object')) { const l = sv().look || {}; o.look = { shirt: l.shirt, shirtTint: l.shirtTint, kit: l.kit }; } const p = rv(o); try { const r = D.last(); if (r) put(r); } catch (e) {} return p; };

  /* ---------- 1. the title ---------- */
  const today = () => { try { return new Date().toLocaleDateString('en-NZ', { day: 'numeric', month: 'long', year: 'numeric' }); } catch (e) { return ''; } }, nm = x => (x && (x.disp || x.name)) || ''; let done = null, tm = 0;
  function title() { const app = $id('rbApp'), s = G(); if (!app || app.hidden || !app.classList.contains('rb-resmode') || !s || !s.won || !s.s3 || !s.s3res || s === done) return; const r = s.s3res; if (!r.done || r.fin !== 'W') return; if (DE.classList.contains('bs-hold') || app.querySelector('[data-mo]')) { if (app.querySelector('[data-mo]')) done = s; return; }
    let e = null; try { e = TOPS_CIRCUIT.eventOf(s.s3.id); } catch (x) {} if (!e) return; done = s; const z = s.s4 && s.s4.sets, n = i => z ? ((z.won && z.won[i]) || 0) : ((s.p[i] && s.p[i].legs) || 0), lv = e.level != null ? e.level : s.s3.level;
    D.has(lv).then(ok => { if (!ok || G() !== s) return; DE.classList.add('bs-hold'); const off = () => DE.classList.remove('bs-hold'), t = setTimeout(off, 45000); D.reveal({ tier: lv, event: e.n, eventId: e.id, player: nm(s.p[0]) || sv().name || 'You', opponent: nm(s.p[1]), score: n(0) + '-' + n(1), date: today() }).then(() => { clearTimeout(t); off(); }, () => { clearTimeout(t); off(); }); }); }

  /* ---------- 2. going up ---------- */
  function up() { const d = document.querySelector('.s5promo'); if (!d || d.dataset.dio) return; d.dataset.dio = '1'; setTimeout(() => { if (!d.isConnected || d.dataset.mo || !/promot/i.test((d.querySelector('.tagp') || {}).textContent || '')) return; const l = [...d.querySelectorAll('.lad>div')].findIndex(x => x.classList.contains('now')); if (l < 1) return; D.has(l).then(ok => { if (ok && d.isConnected) D.lower({ tier: l, title: D.NAMES[D.KEYS[l]], line: 'You are up a level. This is where you play now.' }).catch(e => err('lower', e)); }); }, 350); }

  /* ---------- 4. load ahead ---------- */
  let ahead = null; function soon() { const s = G(); if (!s || s === ahead || !s.s3 || s.done) return; ahead = s; try { const r = String(s.s3.round || ''); if (r === 'F' || /final$/i.test(r) && !/quarter|semi/i.test(r)) { const e = TOPS_CIRCUIT.eventOf(s.s3.id); D.prep(e && e.level != null ? e.level : s.s3.level); } } catch (e) {} }

  const look = () => { tm = 0; try { title(); up(); soon(); } catch (e) { err('look', e); } }; const kick = () => { if (!tm) tm = setTimeout(look, 160); };
  const go = () => { const a = $id('rbApp'); if (a) new MutationObserver(kick).observe(a, { attributes: true, attributeFilter: ['class', 'hidden'], childList: true, subtree: true }); new MutationObserver(kick).observe(DE, { attributes: true, attributeFilter: ['class'] }); new MutationObserver(kick).observe(document.body, { childList: true }); setInterval(() => { if (!document.hidden) soon(); }, 4000); }; if (document.body) go(); else document.addEventListener('DOMContentLoaded', go);

  /* ---------- 3. the shelf ---------- */
  D.shelf = () => { let W = []; try { W = D.wins().reverse(); } catch (e) { return ''; } if (!W.length) return ''; const n = W.length; return `<section class="dio-shelf"><div class="lk-h"><h3>Your sets</h3></div><p class="dio-lead">${n === 1 ? 'One title, one set. Pick it up.' : `${n} titles, each one kept as it was. Pick one up.`}</p><div class="dio-row">${W.slice(0, 24).map(r => `<button type="button" data-dio="${esc(r.id)}" aria-label="${esc(r.event)}, ${esc(r.date)}. Open the miniature"><img src="${D.thumb(r.venue)}" alt="" loading="lazy" onerror="this.closest('button').hidden=true"><b>${esc(r.event)}</b><small>${esc(r.date)}</small></button>`).join('')}</div></section>`; };
  document.addEventListener('click', e => { const b = e.target.closest && e.target.closest('[data-dio]'); if (!b || b.classList.contains('s5promo') || !b.dataset.dio || b.dataset.dio === '1') return; D.view(b.dataset.dio).catch(x => err('view', x)); });
})();
