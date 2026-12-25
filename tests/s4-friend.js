// Friend match flow (backlog 59): tc/s4friend.js + tc/s4friend.css, flag ?friend=1 (FRIEND_DEFAULT_ON at the top of the file is the release switch). usage: node tests/s4-friend.js [dir]
//  P pure series tally: two players, three players, teams, a new room resets, junk in never throws
//  A flag off (390x844 and 360x640): no invite card, no css, no You tag, the game's own Share invite button is still the one shown
//  B flag on, host alone: a full-width Invite button under the room code, 44px or more, text 12px or more, on the first screen; the old Share button is hidden
//  C sharing paths: navigator.share is used when there is one; with no share and a failing clipboard the link shows in a selectable box and prompt() is never called; a working clipboard says copied
//  D a mate joins: the invite shrinks to a compact row, the host sees one You tag (own row only), and after a played match the lobby shows the series and the Start button says Start rematch
//  E result screen: the series line sits above Rematch, 12px or more, and only on an online result
//  F no sideways scroll, no page errors, the flag is remembered from ?friend=1
// Never contacts supabase.co: a stub client stands in for it.
const path = require('path'); const dir = path.resolve(process.argv[2] || path.join(__dirname, '..'));
const F = require(path.join(dir, 'tc/s4friend.js'));
const f = [];
// ---------- P pure ----------
{
  let s = F.addResult(null, 'ABCD', [{ pid: 'a', name: 'Hayden', legs: 2 }, { pid: 'b', name: 'Joel', legs: 1 }], false);
  if (F.seriesText(s) !== 'Hayden 1 – 0 Joel') f.push('P 2p first: ' + F.seriesText(s));
  s = F.addResult(s, 'ABCD', [{ pid: 'a', name: 'Hayden', legs: 0 }, { pid: 'b', name: 'Joel', legs: 2 }], false);
  s = F.addResult(s, 'ABCD', [{ pid: 'b', name: 'Joel', legs: 2 }, { pid: 'a', name: 'Hayden', legs: 1 }], false);   // seat order changes between matches: the pid keeps the row
  if (F.seriesText(s) !== 'Hayden 1 – 2 Joel' || s.games !== 3) f.push('P 2p three matches: ' + F.seriesText(s) + ' ' + s.games);
  const keep = F.addResult(s, 'ABCD', [{ pid: 'a', name: 'Hayden', legs: 1 }, { pid: 'b', name: 'Joel', legs: 1 }], false);
  if (keep.games !== 3) f.push('P a level score counted as a match');
  const t = F.addResult(F.addResult(null, 'R', [{ pid: 'a', name: 'A', legs: 2 }, { pid: 'b', name: 'B', legs: 0 }, { pid: 'c', name: 'C', legs: 1 }], false), 'R', [{ pid: 'a', name: 'A', legs: 0 }, { pid: 'b', name: 'B', legs: 2 }, { pid: 'c', name: 'C', legs: 1 }], false);
  if (F.seriesText(t) !== 'A 1 · B 1 · C 0') f.push('P 3p: ' + F.seriesText(t));
  const tm = F.addResult(null, 'R', [{ pid: 'a', name: 'A', legs: 2, side: 0 }, { pid: 'b', name: 'B', legs: 1, side: 1 }, { pid: 'c', name: 'C', legs: 2, side: 0 }, { pid: 'd', name: 'D', legs: 1, side: 1 }], true);
  if (tm.rows.map(r => r.wins).join() !== '1,0,1,0') f.push('P teams: ' + JSON.stringify(tm.rows));
  const rs = F.addResult(s, 'WXYZ', [{ pid: 'a', name: 'Hayden', legs: 2 }, { pid: 'b', name: 'Joel', legs: 0 }], false);
  if (rs.games !== 1 || rs.room !== 'WXYZ') f.push('P a new room did not reset the series');
  for (const bad of [null, undefined, [], [{}], [{ legs: 'x' }, { legs: 'y' }], 'junk', [{ pid: '<b>', name: '<script>', legs: 1 }, { pid: 'z', legs: 0 }]]) {
    try { const r = F.addResult(null, 'Q', bad, false); const tx = F.seriesText(r); if (/[<>]/.test(tx)) f.push('P markup in the text: ' + tx); } catch (e) { f.push('P threw on ' + JSON.stringify(bad)); }
  }
  { const d = F.addResult(null, 'D', [{ pid: 'a', name: 'Joel', legs: 2 }, { pid: 'b', name: 'Joel', legs: 1 }], false); if (F.seriesText(d) !== 'Joel 1 \u2013 0 Joel (2)') f.push('P same names: ' + F.seriesText(d));
    const n2 = F.addResult(d, 'D', [{ pid: 'x', name: 'Ann', legs: 2 }, { pid: 'y', name: 'Bo', legs: 0 }], false); if (n2.games !== 1 || F.seriesText(n2) !== 'Ann 1 \u2013 0 Bo') f.push('P a whole new player set kept the old series: ' + F.seriesText(n2));
    const n3 = F.addResult(d, 'D', [{ pid: 'a', name: 'Joel', legs: 0 }, { pid: 'z', name: 'Cy', legs: 2 }], false); if (n3.games !== 2) f.push('P a partly new player set wrongly reset'); }
  if (F.seriesText(null) !== '' || F.seriesText({}) !== '') f.push('P empty series text not empty');
  if (F.FRIEND_DEFAULT_ON !== true) f.push('P FRIEND_DEFAULT_ON is not true (rel4 ships it on; ?friend=0 forces it off)');
}
(async () => {
  let chromium; try { ({ chromium } = require('playwright')); } catch (e) { f.push('playwright missing'); return done(); }
  const STUB = `(function(){const mk=(name,cfg)=>{const key=cfg&&cfg.config&&cfg.config.presence&&cfg.config.presence.key;const ch={_h:{},_st:{},sent:[],on(t,o,cb){this._h[t+':'+o.event]=cb;return this;},subscribe(cb){setTimeout(()=>cb('SUBSCRIBED'),20);return this;},async track(m){this._st[key]=[m];const fn=this._h['presence:sync'];fn&&fn();},presenceState(){return this._st;},send(m){this.sent.push(m);},async unsubscribe(){}};if(/^tops-[A-Z]{4}$/.test(name))window.__ch=ch;return ch;};
    window.supabase={createClient:()=>({auth:{getSession:async()=>({data:{session:null}}),onAuthStateChange:()=>({data:{subscription:{unsubscribe(){}}}})},channel:mk,from:()=>({insert:async()=>({}),select:()=>({order:()=>({limit:async()=>({data:[]})})})})})};
    window.__peer=function(key,meta){const ch=NET.chan;ch._st[key]=[Object.assign({name:'Joel',pro:'ray',ready:true,host:false,joined:Date.now()+5,ver:window.TOPS_VER,v6:1},meta||{})];const fn=ch._h['presence:sync'];fn&&fn();};
    window.__prompts=0;window.prompt=function(){window.__prompts++;return null;};})();`;
  const b = await chromium.launch({ args: ['--disable-dev-shm-usage'] });
  const open = async (w, h, q) => {
    const c = await b.newContext({ viewport: { width: w, height: h }, hasTouch: true, isMobile: true, serviceWorkers: 'block' }); const p = await c.newPage(); p._pe = [];
    p.on('pageerror', e => p._pe.push(e.message)); await p.route(/jsdelivr|supabase\.co/, r => r.abort()); await p.addInitScript(STUB);
    await p.goto('file://' + dir + '/index.html?bench=1' + q, { waitUntil: 'commit', timeout: 120000 });
    await p.waitForFunction(() => typeof save !== 'undefined' && typeof openMultiplayer === 'function' && window.TOPS_S4FRIEND, null, { timeout: 120000 });
    await p.evaluate(() => { save.authSeen = true; save.lessonDone = true; save.name = 'Hayden'; save.tcWelSeen = 1; save.tcIntro = 1; save.tcWelcomed = 1; save.walkon = 'none'; persist(); document.querySelectorAll('.s3-wel,#loading').forEach(e => e.remove()); try { $('login').hidden = true; } catch (e) {} });
    return p;
  };
  const host = async p => {
    await p.evaluate(() => openMultiplayer()); await p.waitForTimeout(400); await p.evaluate(() => onlineHost());
    await p.waitForFunction(() => !document.getElementById('onLobby').hidden, null, { timeout: 15000 });
    await p.evaluate(() => { const e = document.getElementById('walkAsk'); if (e) e.remove(); }); await p.waitForTimeout(300);
  };
  const box = (p, sel) => p.evaluate(sel => {
    const e = document.querySelector(sel); if (!e) return null; const r = e.getBoundingClientRect(), cs = getComputedStyle(e);
    return { l: r.left, t: r.top, r: r.right, b: r.bottom, w: r.width, h: r.height, fs: parseFloat(cs.fontSize), vis: cs.display !== 'none' && cs.visibility !== 'hidden' && !e.hidden && r.width > 0, vw: innerWidth, vh: innerHeight };
  }, sel);
  const SIZES = [[390, 844], [360, 640]];
  // A flag off (?friend=0)
  for (const [w, h] of SIZES) {
    const p = await open(w, h, '&friend=0'); await host(p); const tag = 'A ' + w + 'x' + h + ' ';
    const r = await p.evaluate(() => ({ inv: !!document.getElementById('s4fInv'), css: !!document.getElementById('s4f-css'), you: !!document.querySelector('.s4f-you'), cls: document.getElementById('onLobby').classList.contains('s4f'), ser: !!document.querySelector('[id^=s4fSer]') }));
    if (r.inv || r.css || r.you || r.cls || r.ser) f.push(tag + 'flag off left a trace: ' + JSON.stringify(r));
    const sh = await box(p, '#btnOnShare'); if (!sh || !sh.vis) f.push(tag + 'flag off: the game\'s Share invite button is not shown');
    if (p._pe.length) f.push(tag + 'page errors ' + p._pe.slice(0, 2).join(' | '));
    await p.context().close();
  }
  for (const [w, h] of SIZES) {
    const tag = 'on ' + w + 'x' + h + ' ';
    const p = await open(w, h, '');
    const rem = await p.evaluate(() => localStorage.getItem('tops_friend')); if (rem !== null) f.push('F ' + tag + 'no param wrote a flag value ' + rem);
    { const q = await open(w, h, '&friend=1'); const r1 = await q.evaluate(() => localStorage.getItem('tops_friend')); if (r1 !== '1') f.push('F ' + tag + '?friend=1 not remembered'); await q.context().close();
      const z = await open(w, h, '&friend=0'); const r0 = await z.evaluate(() => localStorage.getItem('tops_friend')); if (r0 !== '0') f.push('F ' + tag + '?friend=0 not remembered'); await z.context().close(); }
    await host(p);
    // B host alone
    const go = await box(p, '#s4fGo'), code = await box(p, '#onCode'), sh = await box(p, '#btnOnShare'), cp = await box(p, '#s4fCopyBtn'), lv = await box(p, '#btnOnLeave');
    if (!go || !go.vis) f.push('B ' + tag + 'no Invite button'); else {
      if (go.h < 44) f.push('B ' + tag + 'Invite is ' + go.h + 'px tall');
      if (go.l < 0 || go.r > go.vw + 0.5) f.push('B ' + tag + 'Invite off the screen');
      if (go.w < go.vw * 0.7) f.push('B ' + tag + 'Invite is not full width: ' + go.w);
      if (go.b > go.vh) f.push('B ' + tag + 'Invite is below the first screen (bottom ' + Math.round(go.b) + ' of ' + go.vh + ')');
      if (code && go.t < code.b) f.push('B ' + tag + 'Invite is above the room code');
    }
    if (sh && sh.vis) f.push('B ' + tag + 'the old Share invite button is still shown');
    if (!cp || cp.h < 44 || cp.fs < 12) f.push('B ' + tag + 'Copy link ' + JSON.stringify(cp));
    if (!lv || lv.h < 44) f.push('B ' + tag + 'Leave ' + (lv && lv.h));
    const gofs = await p.evaluate(() => [...document.getElementById('s4fGo').querySelectorAll('span,small')].map(e => parseFloat(getComputedStyle(e).fontSize)));
    if (gofs.some(x => x < 12)) f.push('B ' + tag + 'text under 12px in Invite: ' + gofs);
    const you = await p.evaluate(() => document.querySelectorAll('#onPlayers .s4f-you').length); if (you !== 1) f.push('D ' + tag + 'You tags in the lobby: ' + you);
    // C sharing paths
    await p.evaluate(() => {
      Object.defineProperty(navigator, 'share', { value: undefined, configurable: true });
      Object.defineProperty(navigator, 'clipboard', { value: { writeText: () => Promise.reject(new Error('blocked')) }, configurable: true });
      document.execCommand = () => false;
    });
    await p.evaluate(() => document.getElementById('s4fGo').click()); await p.waitForTimeout(500);
    const man = await p.evaluate(() => {
      const m = document.getElementById('s4fMan'), i = document.getElementById('s4fManIn'), cb = document.getElementById('s4fManCopy');
      return { shown: !!m && !m.hidden, val: i && i.value, ro: i && i.readOnly, prompts: window.__prompts, cbh: cb && cb.getBoundingClientRect().height, ih: i && i.getBoundingClientRect().height, fs: i && parseFloat(getComputedStyle(i).fontSize) };
    });
    if (!man.shown || !/\?join=[A-Z]{4}/.test(man.val || '') || !man.ro) f.push('C ' + tag + 'manual copy box missing: ' + JSON.stringify(man));
    if (man.prompts) f.push('C ' + tag + 'prompt() was called');
    if (man.cbh < 44 || man.ih < 44 || man.fs < 12) f.push('C ' + tag + 'manual box too small: ' + JSON.stringify(man));
    await p.evaluate(() => { Object.defineProperty(navigator, 'clipboard', { value: { writeText: t => { window.__copied = t; return Promise.resolve(); } }, configurable: true }); });
    await p.evaluate(() => document.getElementById('s4fGo').click()); await p.waitForTimeout(400);
    const ok = await p.evaluate(() => ({ msg: document.getElementById('s4fMsg').textContent, copied: window.__copied, man: !document.getElementById('s4fMan').hidden }));
    if (!/copied/i.test(ok.msg) || !/\?join=[A-Z]{4}/.test(ok.copied || '') || ok.man) f.push('C ' + tag + 'copy path: ' + JSON.stringify(ok));
    await p.evaluate(() => { window.__shared = null; Object.defineProperty(navigator, 'share', { value: d => { window.__shared = d; return Promise.resolve(); }, configurable: true }); document.getElementById('s4fGo').click(); }); await p.waitForTimeout(300);
    const sh2 = await p.evaluate(() => window.__shared); if (!sh2 || !/\?join=[A-Z]{4}/.test(sh2.url || '')) f.push('C ' + tag + 'navigator.share not used: ' + JSON.stringify(sh2));
    // D a mate joins
    await p.evaluate(() => window.__peer('g-1')); await p.waitForTimeout(400);
    const mini = await p.evaluate(() => ({ cls: document.getElementById('s4fInv').classList.contains('mini'), t: document.querySelector('#s4fGo span').textContent, copyRow: getComputedStyle(document.querySelector('.s4f-row')).display, you: document.querySelectorAll('#onPlayers .s4f-you').length }));
    if (!mini.cls || !/another/i.test(mini.t) || mini.copyRow !== 'none' || mini.you !== 1) f.push('D ' + tag + 'compact invite after a mate joined: ' + JSON.stringify(mini));
    const go2 = await box(p, '#s4fGo'); if (!go2 || go2.h < 44) f.push('D ' + tag + 'compact Invite under 44px ' + (go2 && go2.h));
    const none = await p.evaluate(() => { const s = document.getElementById('s4fSerLobby'); return !s || s.hidden; }); if (!none) f.push('D ' + tag + 'series shown before any match');
    // a played match in this room: series in the lobby, Start rematch for the host
    await p.evaluate(() => {
      const me = NET.myId; S = { online: true, done: true, teams: false, p: [{ name: 'Hayden', pid: 'pa', key: me, legs: 2 }, { name: 'Joel', pid: 'pb', key: 'g-1', legs: 1 }] };
      TOPS_S4FRIEND._record(); S = null; renderLobby(); TOPS_S4FRIEND._lobbyPaint();
    });
    await p.waitForTimeout(300);
    const lob = await p.evaluate(() => { const s = document.getElementById('s4fSerLobby'), st = document.getElementById('btnOnStart'); return { ser: s && !s.hidden && s.textContent, fs: s && parseFloat(getComputedStyle(s).fontSize), start: st && st.textContent, vis: st && !st.hidden }; });
    if (lob.ser !== 'Series · Hayden 1 – 0 Joel' || lob.fs < 12) f.push('D ' + tag + 'lobby series: ' + JSON.stringify(lob));
    if (!lob.vis || !/^Start rematch/.test(lob.start || '')) f.push('D ' + tag + 'Start button not a rematch: ' + JSON.stringify(lob));
    // E result screen
    await p.evaluate(() => { document.getElementById('btnResultNext').innerHTML = 'Rematch · same room<small>Same pros, teams and rules</small>'; TOPS_S4FRIEND._resultPaint(); document.getElementById('result').hidden = false; });
    await p.waitForTimeout(200);
    const rs = await p.evaluate(() => { const e = document.getElementById('s4fSerRes'), sub = document.getElementById('resSub'); return e && { txt: e.textContent, fs: parseFloat(getComputedStyle(e).fontSize), shown: !e.hidden && (window.TOPS_LOOK || e.offsetWidth > 0) /* the new look has its own online result page (tc/look/61online.js, checked in tests/online-core.js) and hides this line */, after: sub.nextElementSibling === e, r: e.getBoundingClientRect().right, vw: innerWidth }; });
    if (!rs || rs.txt !== 'Series · Hayden 1 – 0 Joel' || rs.fs < 12 || !rs.shown || !rs.after || rs.r > rs.vw) f.push('E ' + tag + 'result series line: ' + JSON.stringify(rs));
    await p.evaluate(() => { document.getElementById('btnResultNext').textContent = 'Continue'; TOPS_S4FRIEND._resultPaint(); });
    const gone = await p.evaluate(() => document.getElementById('s4fSerRes').hidden); if (!gone) f.push('E ' + tag + 'series line shown on a non-online result');
    // a different room starts at nil
    await p.evaluate(() => { NET.room = 'ZZZZ'; TOPS_S4FRIEND._lobbyPaint(); });
    const reset = await p.evaluate(() => document.getElementById('s4fSerLobby').hidden); if (!reset) f.push('D ' + tag + 'series survived a room change');
    const sx = await p.evaluate(() => document.documentElement.scrollWidth > innerWidth); if (sx) f.push('F ' + tag + 'sideways scroll');
    if (p._pe.length) f.push('F ' + tag + 'page errors ' + p._pe.slice(0, 2).join(' | '));
    await p.context().close();
  }

  // ---------- G the real endMatch path, forfeit, teams, 3+ board, share cancel, flag-off trace ----------
  const peers = (p, n) => p.evaluate(n => { const names = [['g-1', 'Joel', 'ray'], ['g-2', 'Phil', 'rex'], ['g-3', 'Dave', 'tui']]; names.slice(0, n).forEach(x => window.__peer(x[0], { name: x[1], pro: x[2] })); }, n);
  const begin = async p => { await p.evaluate(() => { const e = document.getElementById('walkAsk'); if (e) e.remove(); onlineStart(); }); await p.waitForFunction(() => typeof S !== 'undefined' && S && S.online && S.p && S.p.length >= 2, null, { timeout: 30000 }); await p.waitForTimeout(500); };
  const ser = p => p.evaluate(() => ({ t: (document.getElementById('s4fSerRes') || {}).textContent, shown: !!document.getElementById('s4fSerRes') && !document.getElementById('s4fSerRes').hidden, rows: TOPS_S4FRIEND_STATE.series.rows.map(r => r.wins).join(), games: TOPS_S4FRIEND_STATE.series.games, btn: document.getElementById('btnResultNext').textContent }));
  for (const [w, h] of SIZES) {
    const tag = 'G ' + w + 'x' + h + ' ';
    // 3 players: the board You tag at this size, then the real endMatch
    let p = await open(w, h, '&look=0'); /* the old board and result page: with the look on, a match ends only when the match list says so (tests/online-core.js, tests/online-sync.js) and has its own result page */ await host(p); await peers(p, 2); await p.waitForTimeout(300); await begin(p);
    const bd = await p.evaluate(() => { const b = document.getElementById('mpBoard'), r = b.getBoundingClientRect(), y = b.querySelectorAll('.mpb-row.me .s4f-you'); return { hidden: b.hidden, you: y.length, other: b.querySelectorAll('.mpb-row:not(.me) .s4f-you').length, r: r.right, l: r.left, vw: innerWidth, sx: document.documentElement.scrollWidth > innerWidth, fs: y[0] && parseFloat(getComputedStyle(y[0]).fontSize), over: [...b.querySelectorAll('.mpb-row')].some(x => x.scrollWidth > x.clientWidth + 1) }; });
    if (bd.hidden || bd.you !== 1 || bd.other || bd.r > bd.vw + 0.5 || bd.l < 0 || bd.sx || bd.fs < 12 || bd.over) f.push(tag + '3p board You tag: ' + JSON.stringify(bd));
    await p.evaluate(() => { S.p[0].legs = 2; S.p[1].legs = 1; S.p[2].legs = 0; endMatch(); }); await p.waitForTimeout(1800);
    let r = await ser(p); if (r.games !== 1 || r.rows !== '1,0,0' || !r.shown || !/^Series \u00b7 Hayden 1/.test(r.t || '') || !/Rematch/.test(r.btn)) f.push(tag + 'real endMatch 3p: ' + JSON.stringify(r));
    await p.evaluate(() => onlineLeave()); await p.waitForTimeout(300);
    const left = await p.evaluate(() => TOPS_S4FRIEND_STATE.series.games); if (left !== 0) f.push(tag + 'leaving the room kept the series');
    if (p._pe.length) f.push(tag + 'page errors ' + p._pe.slice(0, 2).join(' | '));
    await p.context().close();
  }
  { // 2 players, real endMatch, then a forfeit in the next match of the same room
    const p = await open(390, 844, '&look=0'); await host(p); await peers(p, 1); await begin(p);
    await p.evaluate(() => { S.p[0].legs = 2; S.p[1].legs = 1; endMatch(); }); await p.waitForTimeout(1800);
    let r = await ser(p); if (r.games !== 1 || r.rows !== '1,0' || r.t !== 'Series \u00b7 Hayden 1 \u2013 0 Joel') f.push('G real endMatch 1v1: ' + JSON.stringify(r));
    await p.evaluate(() => { const rb = document.getElementById('btnResultNext'); rb.click(); }); await p.waitForTimeout(500);
    await p.evaluate(() => { window.__peer('g-1', { ready: true }); NET.ready = true; }); await begin(p);
    await p.evaluate(() => { onlineLeft('g-1'); }); await p.waitForTimeout(3000);
    r = await ser(p); if (r.games !== 2 || r.rows !== '2,0' || r.t !== 'Series \u00b7 Hayden 2 \u2013 0 Joel') f.push('G forfeit (the other side left): ' + JSON.stringify(r));
    // share cancelled: no copy, no box, no prompt
    await p.evaluate(() => { document.getElementById('result').hidden = true; });
    await p.evaluate(() => { window.__copied = null; Object.defineProperty(navigator, 'share', { value: () => Promise.reject(Object.assign(new Error('x'), { name: 'AbortError' })), configurable: true }); Object.defineProperty(navigator, 'clipboard', { value: { writeText: t => { window.__copied = t; return Promise.resolve(); } }, configurable: true }); });
    await p.evaluate(() => { const lob = document.getElementById('onLobby'); lob.hidden = false; document.getElementById('s4fGo').click(); }); await p.waitForTimeout(500);
    const ab = await p.evaluate(() => ({ man: !document.getElementById('s4fMan').hidden, msg: document.getElementById('s4fMsg').textContent, copied: window.__copied, prompts: window.__prompts }));
    if (ab.man || ab.msg || ab.copied || ab.prompts) f.push('G share cancelled showed a fallback: ' + JSON.stringify(ab));
    if (p._pe.length) f.push('G 1v1 page errors ' + p._pe.slice(0, 2).join(' | '));
    await p.context().close();
  }
  { // teams: seats 0 and 2 are one side
    const p = await open(390, 844, '&look=0'); await host(p); await p.evaluate(() => { const bt = document.querySelector('#mpMode button[data-v="1"]'); bt.click(); }); await peers(p, 3); await p.waitForTimeout(400); await begin(p);
    const tm = await p.evaluate(() => S.teams); if (!tm) f.push('G teams: the match did not start as teams (test setup)');
    await p.evaluate(() => { S.p[0].legs = 2; S.p[2].legs = 2; S.p[1].legs = 1; S.p[3].legs = 1; endMatch(); }); await p.waitForTimeout(1800);
    const r = await ser(p); if (r.games !== 1 || r.rows !== '1,0,1,0') f.push('G teams real endMatch: ' + JSON.stringify(r));
    await p.context().close();
  }
  for (const [w, h] of SIZES) { // flag off: the css string and the pure API are the only trace
    const p = await open(w, h, '&friend=0'); await host(p);
    const t = await p.evaluate(() => ({ css: typeof window.TOPS_S4FRIEND_CSS, inst: window.__s4fInstalled, el: !!document.querySelector('#s4f-css,#s4fInv,#s4fGo,#s4fSerLobby,#s4fSerRes,.s4f-you,.s4f-inv'), st: typeof window.TOPS_S4FRIEND_STATE, wrap: /s4f|record\(\)/.test(String(endMatch)), ls: localStorage.getItem('tops_friend') }));
    if (t.inst || t.el || t.st !== 'undefined' || t.wrap || t.ls === '1') f.push('G ' + w + 'x' + h + ' flag off left more than the css string: ' + JSON.stringify(t));
    await p.context().close();
  }
  { // the look on: the engine asking to end a match the list says is still going does nothing, and throws nothing
    const p = await open(390, 844, ''); await host(p); await peers(p, 1); await begin(p); await p.evaluate(() => { S.p[0].legs = 2; endMatch(); }); await p.waitForTimeout(2500);
    const r = await p.evaluate(() => ({ done: !!(S && S.done), res: !!(document.getElementById('on6Res') && !document.getElementById('on6Res').hidden), legs: S && S.p[0].legs })); if (r.done || r.res || r.legs !== 0) f.push('H a match ended before the list said so: ' + JSON.stringify(r)); if (p._pe.length) f.push('H page errors ' + p._pe.slice(0, 2).join(' | ')); await p.context().close();
  }
  await b.close(); done();
})().catch(e => { f.push('test crashed: ' + (e && e.stack || e)); done(); });
function done() { if (f.length) { console.log('s4-friend: FAIL\n' + f.join('\n')); process.exit(1); } console.log('s4-friend: PASS'); }
