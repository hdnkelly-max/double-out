/* TOPS LOOK · 79 the last of the old pictures: achievements are struck medals with the number on them (they were emoji and cartoon badges), in the strip, the grid and the tiers.
   Also a net: no player ever reads the words undefined, null or NaN on one of these surfaces. */
(function () {
  if (!window.TOPS_LOOK || !window.TOPS_REST) return; const R = TOPS_REST;
  const N = { nine: '9', leg12: '12', leg15: '15', fish: '170', b2b: '180', three180: '180', firstmax: '180', tonavg: '100', shanghai: '123', madhouse: 'D1', bullout: '50', bulls3: '150', ton40out: '140', tonout: '100', comeback: '0-2', streak10: '10', bounce3: '3', bouncefin: '0', jackpot: '!', whitewash: '3-0', clinical: '3', trebles3: 'T', ones: '111', downs3: '3', bitch3: '26', pissedwin: '6', king: '1', fly: '0', tier180: '180', tierton: '100', tier140: '140', tierbull: '50', tierperf: '10', tierleg: '9', tierwin: 'W', tier26: '26' };
  const M = { L: 'gold', E: 'silver', R: 'bronze' };
  const medal = (n, m, cls) => { const u = R.art('medal_' + (m || 'bronze')); return `<span class="lka ${m || 'bronze'} ${cls || ''}"${u ? ` style="background-image:url(${u})"` : ''}><b class="${n.length > 2 ? 'l' : ''}">${R.esc(n)}</b></span>`; };
  try { achIco = a => a ? (/^exh_/.test(a.id || '') ? medal('W', 'gold') : medal(N[a.id] || (/\d+/.exec(a.n + ' ' + (a.d || '')) || [''])[0].slice(0, 3) || String(a.n || 'W')[0], M[a.t] || 'bronze')) : ''; } catch (e) { console.warn('look medals', e); }
  if (typeof achGridHTML === 'function') { const f = achGridHTML; window.achGridHTML = achGridHTML = function () { let i = 0; const A = ['L', 'E', 'R'].reduce((o, t) => o.concat(ACH.filter(a => a.t === t)), []).filter(a => !achHas(a.id)); return f.apply(this, arguments).replace(/<img class="ach-img lock"[^>]*>/g, () => { const a = A[i++] || {}; return medal(N[a.id] || String(a.n || 'W')[0], 'black', 'off'); }); }; }
  /* the tiers sheet: emblems become medals in the metal you have reached */
  R.on('.tc-sheet.tc-tiers', d => { const go = () => { const D = window.TC_DATA, em = d.querySelectorAll('.s4tr-em'); if (!D || !em.length || d.dataset.lk) return; d.dataset.lk = 1; d.classList.add('lkt'); let t = {}; try { t = TC_API.st().tiers || {}; } catch (e) {} em.forEach((e, i) => { const T = D.TIERS[i], lv = T ? Math.min(3, t[T.id] || 0) : 0; if (T) e.outerHTML = medal(N[T.id] || String(T.stat || 'W').slice(0, 3), lv ? ['bronze', 'silver', 'gold'][lv - 1] : 'black', lv ? '' : 'off'); }); }; go(); setTimeout(go, 60); });
  /* an achievement never sits on the score: from the last dart to the end of the win page it waits, then it shows on the hub */
  const LATE = []; let lt = 0;
  const over = () => { try { const a = document.getElementById('rbApp'); return !!(a && !a.hidden && a.classList.contains('rb-resmode')) || !!(typeof S !== 'undefined' && S && S.done && !document.getElementById('hud').hidden); } catch (e) { return false; } };
  const late = () => { if (over()) return; clearInterval(lt); lt = 0; const f = window.achToast; LATE.splice(0).forEach((a, i) => setTimeout(() => { try { f.apply(window, a); } catch (e) {} }, 700 + i * 400)); };
  if (typeof achToast === 'function') { const _t = achToast; achToast = window.achToast = function () { if (!over()) return _t.apply(this, arguments); LATE.push(arguments); if (!lt) lt = setInterval(late, 500); }; }
  const BAD = /\b(undefined|NaN|null)\b/;
  const clean = root => { const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT); while (w.nextNode()) { const t = w.currentNode; if (BAD.test(t.nodeValue)) { console.warn('look: bad word on screen', t.nodeValue.slice(0, 60)); t.nodeValue = t.nodeValue.replace(/\s*·\s*(undefined|NaN|null)\b/g, '').replace(/\b(undefined|NaN|null)\b\s?/g, ''); } } };
  R.on('.tc-sheet,.ach-toasts,.ach-t,.s3-sheet,.s4s5,.lk-sheet', clean);
  R.on('.ach-toasts', h => { new MutationObserver(L => L.forEach(m => m.addedNodes.forEach(n => n.nodeType === 1 && clean(n)))).observe(h, { childList: true }); });
  window.TOPS_MEDAL = medal;
})();
