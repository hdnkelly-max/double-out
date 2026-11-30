/* S4 first-time-player fixes (Q&D's first-time-player test, Producer 30 Nov), behind the S4 test flag (?s4=1).
   1 Jonno's message: the reply buttons were held until every line had typed (about 5 s of nothing to press). Now the replies are there from
     the start; the lines still type in, quicker; a reply tapped early shows the rest of his lines at once, then yours, then goes on exactly
     as the game's own showMsg does (the 'time' reply, then done(act)). Same screen, same classes, same callback.
   2 Walk on going straight to the match lives in the town (tools/town/glue.js: no street while a held start is on its way).
   3 The creator's That's me: a sticky footer, so it is on screen at 360 whatever is open above it. */
(function () {
  'use strict';
  const FLAG = window.TOPS_LAUNCH ? TOPS_LAUNCH.s4 : (() => { try { const q = new URLSearchParams(location.search).get('s4'); if (q === '1' || q === '0') localStorage.setItem('tops_s4', q); return localStorage.getItem('tops_s4') === '1' || !!window.TOPS_S4BOOT; } catch (e) { return !!window.TOPS_S4BOOT; } })();
  if (!FLAG) return;
  const $id = id => document.getElementById(id);
  const tick = () => { try { if (typeof noiseBurst === 'function') noiseBurst({ dur: .05, freq: 2600, q: 4, gain: .08 }); } catch (e) {} };

  /* ---------- 1 Jonno's message: replies at once ---------- */
  function hookMsg() {
    if (typeof window.showMsg !== 'function' || window.showMsg.__s4ftp) return !!(window.showMsg && window.showMsg.__s4ftp);
    const orig = window.showMsg;
    const fast = function (story, done) {
      if (!story || !Array.isArray(story.lines) || !Array.isArray(story.replies) || !$id('msgThread') || !$id('msgReplies')) return orig.apply(this, arguments);
      $id('msgFrom').textContent = story.from; $id('msgAv').textContent = story.from.split(/\s+/).map(w => w[0]).join('').slice(0, 2).toUpperCase(); $id('msgSub').textContent = 'Mobile';
      const th = $id('msgThread'), rp = $id('msgReplies'); th.innerHTML = ''; rp.innerHTML = ''; showScreen('msg');
      const d = new Date(); $id('phTime').textContent = d.getHours() + ':' + String(d.getMinutes()).padStart(2, '0');
      let i = 0, t = 0, ty = null, picked = false; const T = []; th.setAttribute('aria-live', 'polite');
      const still = (() => { try { return matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { return false; } })();
      const bub = (txt, me) => { const b = document.createElement('div'); b.className = 'bub' + (me ? ' me' : ''); b.textContent = txt; th.appendChild(b); th.scrollTop = 1e6; return b; };
      const step = () => { if (i >= story.lines.length) return; if (still) { while (i < story.lines.length) bub(story.lines[i++]); return; } ty = document.createElement('div'); ty.className = 'bub typing'; ty.innerHTML = '<i></i><i></i><i></i>'; th.appendChild(ty); th.scrollTop = 1e6;
        t = setTimeout(() => { if (ty) ty.remove(); ty = null; bub(story.lines[i++]); tick(); t = setTimeout(step, 160); }, 260 + Math.min(420, story.lines[i].length * 6)); };
      const flush = () => { clearTimeout(t); T.forEach(clearTimeout); if (ty) { ty.remove(); ty = null; } while (i < story.lines.length) bub(story.lines[i++]); };
      const replies = (list, onPick) => { rp.innerHTML = ''; list.forEach(([txt, act]) => { const btn = document.createElement('button'); btn.type = 'button'; btn.textContent = txt; btn.onclick = () => onPick(txt, act); rp.appendChild(btn); }); };
      // one reply only, locked on the first tap (a double tap can't run the callback twice)
      replies(story.replies, (txt, act) => { if (picked) return; picked = true; flush(); bub(txt, true); rp.innerHTML = '';
        if (act === 'time') { const s2 = { lines: story.time || [], replies: story.replies.filter(r => r[1] !== 'time') };
          let p2 = false; replies(s2.replies, (t2, a2) => { if (p2) return; p2 = true; rp.innerHTML = ''; T.forEach(clearTimeout); s2.lines.forEach(l => { if (![...th.children].some(c => c.textContent === l && !c.classList.contains('me'))) bub(l); }); done(a2); });
          s2.lines.forEach((l, k) => T.push(setTimeout(() => bub(l), 300 + k * 450))); }
        else setTimeout(() => done(act), 500); });
      step();
    };
    fast.__s4ftp = 1; fast.__orig = orig; window.showMsg = fast; return true;
  }
  if (!hookMsg()) { let n = 0; const iv = setInterval(() => { if (hookMsg() || ++n > 40) clearInterval(iv); }, 250); }
  /* ---------- 3 the creator's That's me: a sticky footer (it was below the fold on a 360 phone) ---------- */
  document.documentElement.classList.add('s4ftp');
  const css = document.createElement('style');
  css.textContent = 'html.s4ftp #creator .cx-form{padding-bottom:0!important}'
    + 'html.s4ftp #creator .cx-foot{position:sticky;bottom:0;z-index:4;margin:auto calc(-1 * clamp(14px,2.5vw,28px)) 0;padding:12px clamp(14px,2.5vw,28px) max(12px,env(safe-area-inset-bottom,0px));'
    + 'background:linear-gradient(180deg,rgba(5,7,10,0),rgba(5,7,10,.94) 22%,#05070a);flex:none}'
    + 'html.s4ftp #creator .cx-foot #btnCreate{min-height:52px}';
  (document.head || document.documentElement).appendChild(css);
  window.TOPS_S4FTP = { msg: () => !!(window.showMsg && window.showMsg.__s4ftp) };
})();
