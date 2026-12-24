/* S5 LOOK flag (24 Dec): default ON; ?look=0 turns the whole new look off for that page load (never remembered). CSS files in tc/look scope every rule under html.look. */
(function () { let on = true; try { on = new URLSearchParams(location.search).get('look') !== '0'; } catch (e) {} window.TOPS_LOOK = on; if (on) document.documentElement.classList.add('look'); })();
