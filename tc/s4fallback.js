/* S4 FALLBACK (12 Dec, open P2 from the ChatGPT faces review, v6.80). DEFAULT ON, kill switch ?fallback=0 (sticks for the tab; ?fallback=1 forces on). Presentation only: throws, darts and scoring are not touched.
   The problem: friends-only models (tdavid, tlee, tgene) were exempt from the stall rule, so a friend whose file fails for good (404, parse error, offline) stayed invisible for ever, and on a slow
   connection any opponent could stay invisible for a whole leg. Also the player's own figure fell back to the toy (leonard / remy) while their own Tripo file was late.
   RULES. A model file is LATE when it has failed twice or has not landed 12 s after its load began (load wall time; waiting is allowed up to then). A late opponent, friend or not, is drawn as a
   SAME-SEX Tripo cast model that is already loaded (never the player's own model, never the late one, never one that failed twice); with none loaded the first such file is requested and the figure stays
   held (undrawn) until it lands: never the toy, never invisible for ever. The player's own late figure takes the same stand-in (loaded ones at once, a file is requested only when late).
   When the real file lands, game4's loader swaps it in between throws and not once the opponent has thrown in this leg (next leg); a file that failed twice gets one more attempt 45 s later (up to 4 loads).
   Hooks in game4.js: loadChar (note / done / failed / again), s3Rigged (stand-in choice, hold, watch), registration of TOPS_FBCTX next to fxSwapLater. Off: window.TOPS_FB.on() is false and every hook does nothing. */
(function (root) {
  'use strict';
  const DEFAULT_ON = true;   // <<< the one line a release flips; ?fallback=1 / ?fallback=0 override it for a tab
  const readFlag = () => { try { const q = new URLSearchParams(root.location.search).get('fallback'); if (q === '1' || q === '0') { try { root.sessionStorage.setItem('tops_fallback', q); } catch (e) {} return q === '1'; }
    const s = root.sessionStorage && root.sessionStorage.getItem('tops_fallback'); if (s === '1' || s === '0') return s === '1'; } catch (e) {} return DEFAULT_ON; };
  const ON = readFlag();
  let MS = 12000;   // generous timeout: 12 s of load wall time
  try { const q = +new URLSearchParams(root.location.search).get('fallbackms'); if (q >= 500 && q <= 60000) MS = q; } catch (e) {}
  const RETRY_MS = 45000, MAX_LOADS = 4;
  const now = () => (root.performance && performance.now ? performance.now() : Date.now());
  const t0 = {}, tf = {}, pick = {};   // first load start, last failure, by model key
  const SEXF = { taroha: 1, tpriya: 1 };   // player models that are women; the other player models and the friends are men
  const ctx = () => root.TOPS_FBCTX || null;
  const pool = () => { const P = root.TOPS_CASTPIN; return P && P.MODELS ? P.MODELS : []; };
  const sexOf = k => { const m = pool().find(x => x.id === k); return m ? m.sex : (SEXF[k] ? 'f' : 'm'); };
  const hsh = s => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; } return h; };
  function note(k) { if (ON && k && t0[k] == null) t0[k] = now(); }
  function done(k) { delete t0[k]; delete tf[k]; }
  function failed(k) { tf[k] = now(); }
  // true when a file that has not landed has failed twice or has waited past the timeout
  function late(k) { const c = ctx(); if (!ON || !c || !k || c.rigs[k]) return false; return (c.fail[k] | 0) >= 2 || (t0[k] != null && now() - t0[k] >= MS); }
  // a file given up on after two failures gets another go 45 s after its last failure, up to four loads in all
  function again(k) { const c = ctx(); if (!ON || !c) return false; const n = c.fail[k] | 0; if (n >= 2 && n < MAX_LOADS && tf[k] != null && now() - tf[k] >= RETRY_MS) { tf[k] = now(); return true; } return false; }
  // the stand-in for a late model: a loaded same-sex Tripo cast model (never the player's own, never k, never one that failed twice); load a candidate when allowLoad and none is loaded; else null
  function stand(k, allowLoad) {
    const c = ctx(); if (!ON || !c) return null; const sx = sexOf(k), me = c.me();
    const cands = pool().filter(m => m.sex === sx && m.id !== me && m.id !== k && !((c.fail[m.id] | 0) >= 2));
    const ld = cands.filter(m => c.rigs[m.id]); if (ld.length) { if (pick[k] && ld.some(m => m.id === pick[k])) return pick[k]; return (pick[k] = ld[hsh(String(k)) % ld.length].id); }   // sticky: the choice does not flap as more cast files land
    if (allowLoad && cands.length) { const w = cands.find(m => c.wait[m.id]) || cands[0]; try { c.load(w.id); } catch (e) {} }
    return null; }
  // half-way to the timeout, start fetching a stand-in file when none is loaded, so it is ready when the timeout hits (a slow connection otherwise draws the toy or nothing while it downloads)
  function prefetch(k) { const c = ctx(); if (ON && c && k && !c.rigs[k] && t0[k] != null && now() - t0[k] >= MS / 2) stand(k, true); }
  // while an opponent figure is held (undrawn): poll, and once the file has landed, or the file is late and a stand-in is loaded, rebuild it (the game waits out a throw in progress)
  function watch(L0, S0) {
    const c = ctx(); if (!ON || !c || !L0 || !S0) return; const s = now();
    const tick = () => { try { if (c.S() !== S0 || S0.done || c.last() !== L0 || now() - s > 180000) return;
      if (c.held()) { const k = c.key(L0); prefetch(k); if (k && (c.rigs[k] || (late(k) && stand(k, true)))) { c.rebuild(L0, S0); return; } }
    } catch (e) { return; } setTimeout(tick, 500); };
    setTimeout(tick, 500); }
  // the player's own figure: when their file is late and a stand-in is loaded, or when the real file lands, rebuild it between throws (a live match included)
  const seenMe = new WeakSet();
  function watchMe(M0) {
    const c = ctx(); if (!ON || !c || !M0 || seenMe.has(M0)) return; seenMe.add(M0); const s = now();
    const tick = () => { try { if (c.lastMe() !== M0 || now() - s > 180000) return; const k = c.meKey(); if (!k) return; prefetch(k);
      const w = c.rigs[k] ? k : (late(k) ? stand(k, true) : null); if (w && c.curMe() !== w && c.rebuildMe(M0)) return; if (c.rigs[k] && c.curMe() === k) return;
    } catch (e) { return; } setTimeout(tick, 500); };
    setTimeout(tick, 500); }
  root.TOPS_FB = { watchMe, on: () => ON, ms: () => MS, note, done, failed, late, again, stand, watch, sexOf, DEFAULT_ON };
})(typeof window !== 'undefined' ? window : globalThis);
