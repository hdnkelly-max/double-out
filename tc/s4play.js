/* TOPS S4 · PLAY SCREEN RESTYLE flag (?play=1, tops_play=1, ?play=0 clears). Adds html.s4play only; all the work is in s4play.css. */
(function () {
  try {
    let on = /[?&]play=1/.test(location.search) || localStorage.getItem('tops_play') === '1';
    if (/[?&]play=1/.test(location.search)) localStorage.setItem('tops_play', '1');
    if (/[?&]play=0/.test(location.search)) { localStorage.removeItem('tops_play'); on = false; }
    if (on) document.documentElement.classList.add('s4play');
  } catch (e) {}
})();
