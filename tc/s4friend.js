/* TOPS S4 FRIEND MATCH FLOW (Experience, 11 Dec; backlog 59). Behind ?friend=1 (localStorage tops_friend, ?friend=0 turns it off for good).
   The mode Hayden plays with his mates. Three small fixes from the audit, all DOM on top of the game's own multiplayer code; nothing in the netcode, the
   match rules or the save changes, and nothing is written to the save.
     1. INVITE IN ONE TAP. The host's lobby had a small ghost "Share invite" next to Leave, and when the share sheet and the clipboard both failed
        (Messenger and other in-app browsers) the game fell back to prompt(). Now a full-width Invite button sits right under the room code while the host is alone,
        it shrinks to a compact row once a mate is in, and when sharing fails the link shows in a selectable box with a Copy button. No prompt().
     2. REMATCH WITH A SCORE. The room keeps a series tally (in this page's memory, keyed by room code, never saved): "Series Hayden 1 – 0 Joel", on the
        result screen above Rematch and in the lobby under the room code. The host's button reads "Start rematch" once a match has been played.
     3. WHO IS WHO. Your own row in the lobby and on the 3-plus player board carries a "You" tag, so a room of mates with similar names is never a guess.
   The flag constant below is the release switch: FRIEND_DEFAULT_ON=true turns it on for everyone (a player can still say ?friend=0).
   Flag off: this file installs nothing (no css, no element, no wrapper). The pure series helpers are exported for the test either way. */
(function (root) {
  'use strict';
  const FRIEND_DEFAULT_ON = false;   // release: flip this one line

  /* ---------------- pure: the series tally ---------------- */
  // series = { room, games, rows: [{ pid, name, wins }] }  (rows keep first-seen order)
  const clean = s => String(s == null ? '' : s).replace(/[<>]/g, '').trim().slice(0, 14) || 'Mate';
  function emptySeries(room) { return { room: room || '', games: 0, rows: [] }; }
  // players: [{ pid, name, legs, side }] side = 0/1 for teams (winners are the whole side), undefined otherwise. Returns the same series object, never throws.
  function addResult(series, room, players, teams) {
    try {
      if (!series || series.room !== room) series = emptySeries(room);
      if (!Array.isArray(players) || players.length < 2) return series;
      // a completely different set of players in the same room code is a new series
      if (series.rows.length && !players.some(p => series.rows.some(r => r.pid === String(p.pid == null || p.pid === '' ? p.name : p.pid)))) series = emptySeries(room);
      let max = -1; players.forEach(p => { const l = +p.legs; if (!isNaN(l) && l > max) max = l; });
      if (max < 0) return series;
      const win = new Set();
      players.forEach((p, i) => { if (+p.legs === max) win.add(i); });
      if (teams) { const sides = new Set([...win].map(i => players[i].side)); players.forEach((p, i) => { if (sides.has(p.side)) win.add(i); }); }
      if (win.size === players.length) return series;   // nobody ahead: not a result
      series.games++;
      players.forEach((p, i) => {
        const key = String(p.pid == null || p.pid === '' ? p.name : p.pid);
        let r = series.rows.find(x => x.pid === key);
        if (!r) { r = { pid: key, name: clean(p.name), wins: 0 }; series.rows.push(r); }
        r.name = clean(p.name);
        if (win.has(i)) r.wins++;
      });
    } catch (e) {}
    return series;
  }
  // "Hayden 1 – 0 Joel" for two, "Hayden 2 · Joel 1 · Phil 0" for more; leader first when more than two. '' before the first result.
  function seriesText(series) {
    try {
      if (!series || !series.games || !series.rows.length) return '';
      const seen = {}; const rows = series.rows.map(r => { const k = r.name.toLowerCase(); seen[k] = (seen[k] || 0) + 1; return seen[k] > 1 ? { name: r.name + ' (' + seen[k] + ')', wins: r.wins } : r; });
      if (rows.length === 2) return rows[0].name + ' ' + rows[0].wins + ' – ' + rows[1].wins + ' ' + rows[1].name;
      return rows.slice().sort((a, b) => b.wins - a.wins).map(r => r.name + ' ' + r.wins).join(' · ');
    } catch (e) { return ''; }
  }
  const API = { FRIEND_DEFAULT_ON, emptySeries, addResult, seriesText };
  if (typeof module !== 'undefined' && module.exports) { module.exports = API; return; }
  root.TOPS_S4FRIEND = API;

  /* ---------------- the flag ---------------- */
  function flagOn() {
    try {
      const q = /[?&]friend=(\d)/.exec(location.search);
      if (q) { localStorage.setItem('tops_friend', q[1] === '1' ? '1' : '0'); return q[1] === '1'; }
      const v = localStorage.getItem('tops_friend');
      return v === '1' ? true : v === '0' ? false : FRIEND_DEFAULT_ON;
    } catch (e) { return FRIEND_DEFAULT_ON; }
  }
  if (typeof document === 'undefined' || !flagOn()) return;
  if (typeof renderLobby !== 'function' || typeof shareInvite !== 'function') return;

  const $id = id => document.getElementById(id);
  const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const F = { series: emptySeries(''), busy: false };
  window.TOPS_S4FRIEND_STATE = F;

  const CSS = window.TOPS_S4FRIEND_CSS || '';   // tc/s4friend.css, handed over by build.js
  function css() { if ($id('s4f-css')) return; const s = document.createElement('style'); s.id = 's4f-css'; s.textContent = CSS; document.head.appendChild(s); }

  /* ---------------- 1. invite ---------------- */
  function inviteBits() {
    const code = NET.room, o = mpCfgOpts(), url = inviteUrl(code);
    const text = 'Darts? ' + (save.name || 'I') + ' opened a TOPS room. ' + mpFmtText(o) + ' · ' + mpLevelName(o.level) + ' standard. Tap to join:';
    return { code, url, text, full: text + ' ' + url };
  }
  async function copyText(t) {
    try { if (navigator.clipboard && navigator.clipboard.writeText) { await navigator.clipboard.writeText(t); return true; } } catch (e) {}
    try { const ta = document.createElement('textarea'); ta.value = t; ta.setAttribute('readonly', ''); ta.style.cssText = 'position:fixed;left:-9999px;top:0;opacity:0'; document.body.appendChild(ta); ta.select(); ta.setSelectionRange(0, t.length); const ok = document.execCommand && document.execCommand('copy'); ta.remove(); return !!ok; } catch (e) { return false; }
  }
  function say(t) { const m = $id('s4fMsg'); if (m) { m.textContent = t; clearTimeout(say.t); if (t) say.t = setTimeout(() => { const n = $id('s4fMsg'); if (n) n.textContent = ''; }, 3500); } }
  function manual(b) {
    const box = $id('s4fMan'); if (!box) return;
    box.hidden = false; box.innerHTML = '<p>Copy this and paste it in your group chat.</p><input id="s4fManIn" readonly aria-label="Invite link" value="' + esc(b.full) + '"><button type="button" id="s4fManCopy">Copy</button>';
    const inp = $id('s4fManIn'); setTimeout(() => { try { inp.focus(); inp.select(); inp.setSelectionRange(0, inp.value.length); } catch (e) {} }, 30);
    $id('s4fManCopy').onclick = async () => { try { inp.select(); inp.setSelectionRange(0, inp.value.length); } catch (e) {} const ok = await copyText(b.full); say(ok ? 'Copied. Paste it in the group chat.' : 'Press and hold the link, then Copy.'); };
  }
  async function invite() {
    if (!NET.room || F.busy) return; F.busy = true;
    try {
      const b = inviteBits();
      try { if (navigator.share) { await navigator.share({ title: 'TOPS darts', text: b.text, url: b.url }); return; } } catch (e) { if (e && e.name === 'AbortError') return; }
      const ok = await copyText(b.full);
      if (ok) { say('Invite copied. Paste it in the group chat.'); const man = $id('s4fMan'); if (man) man.hidden = true; try { trackEv('invite_copy'); } catch (e) {} }
      else { manual(b); try { trackEv('invite_manual'); } catch (e) {} }
    } finally { F.busy = false; }
  }
  async function copyLink() {
    if (!NET.room) return; const b = inviteBits(); const ok = await copyText(b.full);
    if (ok) { say('Invite copied. Paste it in the group chat.'); const man = $id('s4fMan'); if (man) man.hidden = true; } else manual(b);
  }
  function lobbyBuild() {
    const lob = $id('onLobby'); if (!lob) return null;
    lob.classList.add('s4f');
    let inv = $id('s4fInv');
    if (!inv) {
      inv = document.createElement('div'); inv.id = 's4fInv'; inv.className = 's4f-inv';
      inv.innerHTML = '<button type="button" class="s4f-go" id="s4fGo"><span>Invite a mate</span><small>Opens your messages with the link ready</small></button>' +
        '<div class="s4f-row"><button type="button" id="s4fCopyBtn">Copy link</button></div><p class="s4f-msg" id="s4fMsg" role="status"></p><div class="s4f-man" id="s4fMan" hidden></div>';
      const head = lob.querySelector('.on-lhead'); head.parentNode.insertBefore(inv, head.nextSibling);
      $id('s4fGo').onclick = invite; $id('s4fCopyBtn').onclick = copyLink;
      let ser = $id('s4fSerLobby'); if (!ser) { ser = document.createElement('p'); ser.id = 's4fSerLobby'; ser.className = 's4f-ser'; ser.hidden = true; inv.parentNode.insertBefore(ser, inv); }
    }
    return inv;
  }
  function lobbyPaint() {
    if (F.painting) return; F.painting = true;
    try {
      const lob = $id('onLobby'); if (!lob || lob.hidden) return;
      const inv = lobbyBuild(); if (!inv) return;
      const host = NET.seat === 0, n = (typeof mpPeers === 'function' ? mpPeers().length : 0);
      const hid = !host || n >= 5 || !!NET.started; if (inv.hidden !== hid) inv.hidden = hid;
      if (inv.classList.contains('mini') !== (n >= 2)) inv.classList.toggle('mini', n >= 2);
      const go = $id('s4fGo'); if (go) { const sp = go.querySelector('span'); const want = n >= 2 ? 'Invite another mate' : 'Invite a mate'; if (sp && sp.textContent !== want) sp.textContent = want; }
      // series under the room code
      if (F.series.room !== NET.room) F.series = emptySeries(NET.room);
      const ser = $id('s4fSerLobby'), t = seriesText(F.series);
      if (ser) { const h = t ? 'Series · <b>' + esc(t) + '</b>' : ''; if (ser.innerHTML !== h) ser.innerHTML = h; if (ser.hidden !== !t) ser.hidden = !t; }
      // the host's start button: a rematch once a match has been played in this room
      const st = $id('btnOnStart'), tn = st && st.firstChild;
      if (st && F.series.games && tn && tn.nodeType === 3 && /^Start match/.test(tn.data)) tn.data = tn.data.replace(/^Start match/, 'Start rematch');
      // 3. who is who: a You tag on your own row
      lob.querySelectorAll('.onp.me .onp-n b').forEach(b => { if (!b.querySelector('.s4f-you')) { const y = document.createElement('i'); y.className = 's4f-you'; y.textContent = 'You'; b.appendChild(y); } });
    } catch (e) {} finally { F.painting = false; }
  }
  function boardPaint() {
    try { document.querySelectorAll('#mpBoard .mpb-row.me .mpb-n b').forEach(b => { if (!b.querySelector('.s4f-you')) { const y = document.createElement('i'); y.className = 's4f-you'; y.textContent = 'You'; b.appendChild(y); } }); } catch (e) {}
  }

  /* ---------------- 2. series ---------------- */
  function record() {
    try {
      if (typeof S === 'undefined' || !S || !S.online || !S.done || S.s4fRec || !S.p || S.p.length < 2) return;
      S.s4fRec = 1;
      const players = S.p.map((p, i) => ({ pid: p.pid || p.key || p.name, name: p.gname || p.name, legs: p.legs, side: S.teams ? i % 2 : undefined }));
      F.series = addResult(F.series, NET.room, players, !!S.teams);
    } catch (e) {}
  }
  function resultPaint() {
    try {
      const t = seriesText(F.series), sub = $id('resSub'); if (!sub) return;
      let el = $id('s4fSerRes');
      if (!t) { if (el && !el.hidden) el.hidden = true; return; }
      if (!el) { el = document.createElement('p'); el.id = 's4fSerRes'; el.className = 's4f-ser res'; sub.parentNode.insertBefore(el, sub.nextSibling); }
      const nb = $id('btnResultNext'), online = nb && /Rematch/.test(nb.textContent);
      const h = 'Series · <b>' + esc(t) + '</b>'; if (el.hidden !== !online) el.hidden = !online; if (el.innerHTML !== h) el.innerHTML = h;
    } catch (e) {}
  }

  /* ---------------- wiring ---------------- */
  function install() {
    if (window.__s4fInstalled) return; window.__s4fInstalled = 1;
    css();
    // the old Share invite button (hidden by css) and the lobby's own invite
    const lob = $id('onLobby');
    if (lob) {
      lobbyBuild(); lobbyPaint();
      new MutationObserver(() => lobbyPaint()).observe(lob, { childList: true, subtree: true, attributes: true, attributeFilter: ['hidden'] });
    }
    const bd = $id('mpBoard'); if (bd) new MutationObserver(() => boardPaint()).observe(bd, { childList: true });
    const _em = endMatch;
    endMatch = function () { const r = _em.apply(this, arguments); try { record(); resultPaint(); setTimeout(resultPaint, 300); setTimeout(resultPaint, 1500); lobbyPaint(); } catch (e) {} return r; };
    if (typeof onlineLeave === 'function') { const _ol = onlineLeave; onlineLeave = function () { F.series = emptySeries(''); return _ol.apply(this, arguments); }; const lb = $id('btnOnLeave'); if (lb) lb.onclick = onlineLeave; }
    if (typeof resultOnlineButtons === 'function') { const _rb = resultOnlineButtons; resultOnlineButtons = function (on) { const r = _rb.apply(this, arguments); try { resultPaint(); } catch (e) {} return r; }; }
  }
  Object.assign(API, { _record: record, _resultPaint: resultPaint, _lobbyPaint: lobbyPaint });   // for the test
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', install); else install();
})(typeof window !== 'undefined' ? window : this);
