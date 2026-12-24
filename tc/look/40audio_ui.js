/* TOPS SOUND, part 3: the mix sliders (Music, Crowd, Caller, Effects). Kept on the phone in localStorage 'tops_mix', never in the save.
   TOPS_SND.mixUI() returns the block; it is put in the menu sheet (under Sound and Caller) and in the match menu. */
(function () {
  'use strict';
  if (!window.TOPS_LOOK || !window.TOPS_SND || !TOPS_SND.engine) return; const SND = window.TOPS_SND;
  const ROWS = [['music', 'Music', () => null], ['crowd', 'Crowd', () => SND.react('ton')], ['caller', 'Caller', () => SND.say('s26')], ['sfx', 'Effects', () => SND.play('hit_treble')]];
  SND.mixUI = function () {
    const d = document.createElement('div'); d.className = 'snd-mix'; d.setAttribute('role', 'group'); d.setAttribute('aria-label', 'Sound levels'); const m = SND.mix();
    d.innerHTML = ROWS.map(([k, n]) => `<label class="snd-r"><span>${n}</span><input type="range" min="0" max="100" step="5" value="${Math.round(m[k] * 100)}" data-k="${k}" aria-label="${n} level"><output>${Math.round(m[k] * 100)}</output></label>`).join('');
    const paint = i => { i.style.setProperty('--v', i.value + '%'); i.nextElementSibling.textContent = i.value === '0' ? 'Off' : i.value; };
    d.querySelectorAll('input').forEach(i => { paint(i); i.addEventListener('input', () => { SND.setMix({ [i.dataset.k]: i.value / 100 }); paint(i); }); i.addEventListener('change', () => { const r = ROWS.find(x => x[0] === i.dataset.k); try { r && +i.value && r[2](); } catch (e) {} }); });
    ['pointerdown', 'touchstart', 'click'].forEach(t => d.addEventListener(t, e => e.stopPropagation(), { passive: true })); return d;
  };
  const put = () => { try {
    const s = document.getElementById('rbMenuSheet'); if (s && s.dataset.s4 && !s.querySelector('.snd-mix')) { const a = s.querySelector('.s4r-sw'); if (a) a.after(SND.mixUI()); }
    const l = document.getElementById('lkMenu'); if (l && !l.querySelector('.snd-mix')) { const q = l.querySelector('#btnQuit'); l.insertBefore(SND.mixUI(), q && q.parentNode === l ? q : null); } } catch (e) {} };
  put(); addEventListener('load', put);   /* the match menu is part of the page: the rows are there before it is first opened */
  document.addEventListener('click', e => { const t = e.target && e.target.closest && e.target.closest('#rbMenu,#btnMenu'); if (t) { [20, 120].forEach(ms => setTimeout(put, ms)); setTimeout(() => { document.querySelectorAll('.snd-mix').forEach(x => { const m = SND.mix(); x.querySelectorAll('input').forEach(i => { i.value = Math.round(m[i.dataset.k] * 100); i.style.setProperty('--v', i.value + '%'); i.nextElementSibling.textContent = i.value === '0' ? 'Off' : i.value; }); }); }, 140); } }, true);
})();
