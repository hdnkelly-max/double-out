/* TOPS S4 · SHARED UI REMAP (flag ?ui=1, localStorage tops_ui=1, ?ui=0 clears). M11.
   The shell (cards, rebrand, house, settings...) grew its own palette: teal-black surfaces, a lime accent, five golds, six reds, Manrope.
   With the flag on, this walks the loaded stylesheets once and rewrites those literals to the s4tok.css tokens IN PLACE (CSSOM), so the
   cascade order is exactly what it was. Lime fills become a deeper red (#C81E25, ivory text 4.86:1) with ivory text (red is the one primary). Flag off: nothing runs, no style is touched.
   No gameplay, scoring, throw, economy or reward code. */
(function () {
  'use strict';
  let on = false;
  try {
    on = /[?&]ui=1/.test(location.search) || localStorage.getItem('tops_ui') === '1';
    if (/[?&]ui=1/.test(location.search)) localStorage.setItem('tops_ui', '1');
    if (/[?&]ui=0/.test(location.search)) { localStorage.removeItem('tops_ui'); on = false; }
  } catch (e) {}
  if (!on) return;
  const root = document.documentElement; root.classList.add('s4ui');
  const rgb = (h) => [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)];
  const MAP = {}; const put = (list, tok) => list.split(' ').forEach(h => MAP[rgb(h).join(',')] = tok);
  const TOK = { red: 'E2232A', gold: 'F2C14E', text: 'F1ECE2', sub: 'B9B4AA', muted: '8D9391', canvas: '101114', surface: '1C1D21', raised: '24262B', divider: '34363C' };
  put('E1262D D7232D E2232A C9554A D8353A E0262C', 'red');
  put('F3D77A E9C46A D4AF37 C99A2E C49A52 EBD3A3 F2C14E E6C35C DDB44A', 'gold');
  put('F2F2F2 F4F1EA EDECE5 E6E7EA F1ECE2 F4F4F5', 'text');
  put('D6D7DB CFD0D4 C9C6BF C9CCD2 D6DBE2 C4C6CC B3BDBB A3A6AD A3A5AB B9B4AA', 'sub');
  put('9A9DA5 9AA7A5 9AA5A0 8F929A 8D9391', 'muted');
  put('0A0B0E 0F1013 10191A 101114', 'canvas');
  put('16171C 14161B 192426 1C1D21', 'surface');
  put('2A2C33 2A2D34 2A2D35 2B2D32 263335 24262B', 'raised');
  put('34413F 34363C', 'divider');
  const LIME = { '198,243,107': 1, '216,242,90': 1 };
  const V = { base: 'canvas', surface: 'surface', raised: 'raised', text: 'text', muted: 'muted', red: 'red', gold: 'gold', divider: 'divider', lime: 'text' };
  Object.keys(V).forEach(k => root.style.setProperty('--' + k, '#' + TOK[V[k]]));
  const reC = /rgba?\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)\s*(?:,\s*([\d.]+)\s*)?\)/g;
  const swap = (val) => val.replace(reC, (m, r, g, b, a) => {
    const k = r + ',' + g + ',' + b; if (LIME[k]) { const t = rgb(TOK.text); return a == null ? 'rgb(' + t + ')' : 'rgba(' + t + ',' + a + ')'; }
    const t = MAP[k]; if (!t) return m; const c = rgb(TOK[t]); return a == null ? 'rgb(' + c + ')' : 'rgba(' + c + ',' + a + ')';
  });
  const done = new WeakSet();
  function fix(rules) {
    for (const rule of rules) {
      if (rule.cssRules && !rule.style) { try { fix(rule.cssRules); } catch (e) {} continue; }
      const st = rule.style; if (!st || rule.type === 5 /* font-face */ || done.has(rule)) continue; done.add(rule);
      const len = st.length, props = []; let pend = false; for (let i = 0; i < len; i++) props.push(st[i]);
      for (const p of props) {
        if (p.startsWith('--')) continue;
        let v = st.getPropertyValue(p); if (!v) { pend = true; continue; } const pr = st.getPropertyPriority(p);
        if ((p === 'background' || p === 'background-color') && !/gradient|url/i.test(v)) {
          const mm = v.match(/rgba?\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)/);
          if ((mm && LIME[mm[1] + ',' + mm[2] + ',' + mm[3]]) || /var\(\s*--lime/.test(v)) {
            st.setProperty(p, '#C81E25', 'important'); st.setProperty('color', '#' + TOK.text, 'important'); continue;
          }
        }
        let nv = swap(v);
        if (p.indexOf('font') === 0 && /manrope/i.test(nv)) nv = nv.replace(/["']?Manrope["']?/gi, 'Inter');
        if (nv !== v) { try { st.setProperty(p, nv, pr); } catch (e) {} }
      }
      if (pend) { try { const ct = st.cssText, nt = swap(ct); if (nt !== ct) st.cssText = nt; } catch (e) {} }   /* shorthands holding var() read back empty; rewrite them through cssText */
    }
  }
  function run() { for (const sh of Array.from(document.styleSheets)) { try { fix(sh.cssRules); } catch (e) {} } }
  const go = () => { run(); setTimeout(run, 1500); setTimeout(run, 6000); };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', go); else go();


  /* S13 icon family: the 24-grid line icons (46 of them) were drawn at stroke 1.5 to 3 with mixed caps. One weight, round caps and joins.
     CSS beats the presentation attribute, so no markup changes. Filled and non-24 icons are left alone. */
  try {
    const st = document.createElement('style');
    st.textContent = 'html.s4ui svg[viewBox="0 0 24 24"] [stroke]:not([stroke="none"]){stroke-width:1.75;stroke-linecap:round;stroke-linejoin:round}' +
      'html.s4ui svg[viewBox="0 0 24 24"][stroke]:not([stroke="none"]){stroke-width:1.75;stroke-linecap:round;stroke-linejoin:round}';
    (document.head || root).appendChild(st);
  } catch (e) {}
  /* S14 empty states: a dead-end "No X yet" gets one short next step. Exact text match only; text nodes only (no markup, no handlers touched). */
  const EMPTY = {
    'No results yet': 'No results yet. Play a match and it lands here.',
    'No events yet': 'No events yet. Your next event shows here once it is booked.',
    'No season running yet': 'No season yet. Enter an event to start one.',
    'No rivals yet': 'No rivals yet. They show up as you play.',
    'No one on the board yet.': 'Nobody on the board yet. Be the first.',
    'No perks yet.': 'No perks yet. Perks you unlock show up here.',
    'No cards yet.': 'No cards yet. Packs you open fill this.',
    'No form yet': 'No form yet. Play a match to build it.',
    'No match data yet': 'No match data yet. Finish a match to see it.'
  };
  function copy(root) {
    const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    let n; while ((n = w.nextNode())) { const t = n.nodeValue.trim(); if (t.length < 40 && EMPTY[t] && n.parentElement && n.parentElement.textContent.trim() === t && (!n.parentElement.nextElementSibling || !/\S/.test(n.parentElement.nextElementSibling.textContent)) && (!n.parentElement.parentElement || n.parentElement.parentElement.textContent.trim().length < t.length + 8)) n.nodeValue = n.nodeValue.replace(t, EMPTY[t]); }
  }
  const cpy = () => { try { copy(document.body); } catch (e) {} };
  try { new MutationObserver(() => { clearTimeout(window.__s4uiC); window.__s4uiC = setTimeout(cpy, 150); }).observe(document.body || root, { childList: true, subtree: true }); } catch (e) {}
  try { new MutationObserver(() => { clearTimeout(window.__s4uiT); window.__s4uiT = setTimeout(run, 120); }).observe(document.head, { childList: true }); } catch (e) {}
})();
