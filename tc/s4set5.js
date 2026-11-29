/* S4 set 5 (Experience designs wip/s4/redesign/set5, ChatGPT 9.0; built by Experience on exp-s4-polish), behind ?s4=1.
   1 Money match offer: a new step in front of the game's own moneyMatch(). It says what's on the line before the match starts
     (the purse MM_PAY[tier], no stake, best of 3, no points) and PLAY calls the same moneyMatch() it always did. The opponent is
     drawn inside moneyMatch(), so the card names the back room, not a person, and gives his average as the range it is rolled from.
   (the in-play money identity lives in tc/s4bug.js + tc/s4polish.css) */
(function () {
  'use strict';
  const FLAG = (() => { try { const q = new URLSearchParams(location.search).get('s4'); if (q === '1' || q === '0') localStorage.setItem('tops_s4', q); return localStorage.getItem('tops_s4') === '1'; } catch (e) { return false; } })();
  if (!FLAG) return;
  const $id = id => document.getElementById(id);
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const cash = n => '$' + Math.round(n || 0).toLocaleString('en-NZ');
  const LOG = (e, d) => { try { window.TOPS_LOG && TOPS_LOG.log(e, d || {}); } catch (x) {} };

  /* ---------- 1 money match offer ---------- */
  function mmData() { const c = career(); const t = Math.max(0, Math.min(6, c.tier | 0)); const purse = (typeof MM_PAY !== 'undefined' && MM_PAY[t]) || 30; const T = (typeof TIERS !== 'undefined' && TIERS[t]) || { avg: 50, venue: 'The Kauri Arms' };
    return { purse, bank: c.bank || 0, lo: Math.round(T.avg - 4), hi: Math.round(T.avg + 2), venue: T.venue || '', tier: t }; }
  function offer(go) {
    const old = $id('s4mm'); if (old) old.remove(); let d; try { d = mmData(); } catch (e) { return go(); }
    let face = ''; try { face = (typeof V !== 'undefined' && V.portrait) ? V.portrait(save.look, save.name, d.tier, 0) || '' : ''; } catch (e) {}
    const el = document.createElement('div'); el.id = 's4mm'; el.className = 's4s5 fb'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); el.setAttribute('aria-labelledby', 's4mmH');
    el.innerHTML = `<div class="bg" style="background-image:url(assets/rb/backroom.jpg)"></div><button type="button" class="xbtn" aria-label="Close">✕</button>
      <div class="low"><span class="tagp g">Money match · back room</span>
        <div class="pot" id="s4mmH">${cash(d.purse)}<small>to the winner</small></div>
        <div class="mmv"><div><span class="hd">${face ? `<img alt="" src="${face}">` : ''}</span><b>${esc((save.name || 'You').split(' ')[0])}</b><small>You</small></div><span class="v">VS</span>
          <div><span class="hd q">?</span><b>A regular</b><small>Avg about ${d.lo}–${d.hi}</small></div></div>
        <div class="cells two"><div class="gold"><small>Win</small><b>+${cash(d.purse)}</b><span>bank goes to ${cash(d.bank + d.purse)}</span></div><div><small>Lose</small><b>$0</b><span>no entry fee · bank stays ${cash(d.bank)}</span></div></div>
        <p class="ln">Best of 3 legs. No points, no promotion: just the cash.</p>
        <button type="button" class="go2" data-a="play">Play money match<small>Free to play · ${cash(d.purse)} to the winner</small></button>
        <button type="button" class="ghost2" data-a="no">Not tonight</button></div>`;
    document.body.appendChild(el); requestAnimationFrame(() => el.classList.add('on'));
    const close = () => { el.classList.remove('on'); setTimeout(() => el.remove(), 250); };
    el.querySelector('.xbtn').onclick = () => { LOG('s4_mm_offer', { a: 'close' }); close(); };
    el.querySelector('[data-a="no"]').onclick = () => { LOG('s4_mm_offer', { a: 'no' }); close(); };
    el.querySelector('[data-a="play"]').onclick = ev => { const b = ev.currentTarget; if (b.dataset.busy) return; b.dataset.busy = '1'; LOG('s4_mm_offer', { a: 'play', purse: d.purse }); el.remove(); go(); };
    try { el.querySelector('[data-a="play"]').focus({ preventScroll: true }); } catch (e) {}
  }
  if (typeof moneyMatch === 'function') { const prev = moneyMatch; let pass = false;
    moneyMatch = function () { const a = arguments, self = this; if (pass) return prev.apply(self, a); offer(() => { pass = true; try { return prev.apply(self, a); } finally { pass = false; } }); };
    // buttons bound to the old function keep working through the offer
    try { document.querySelectorAll('button').forEach(b => { if (b.onclick === prev) b.onclick = moneyMatch; }); } catch (e) {} }

  window.TOPS_S4SET5 = { offer, mmData };
})();
