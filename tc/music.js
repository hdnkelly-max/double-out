// Season 4 music (Engine). Off unless ?s4=1 (TOPS_S4FLAG, tc/s4.js).
//  1. Venue music on the menus: one original track per venue (tools/music/gen.py, made in code, ours outright), your Circuit
//     level's venue first, then the other five shuffled. Replaces Lee's two-track menu loop (v09 stands down: TOPS_MUSIC).
//  2. Walk-on songs: ~40 well-known darts walk-ons stored as their official YouTube video IDs (title, artist, mood), browsable
//     by mood in the creator's new Walk-on step, or any YouTube link pasted in (we pull the video ID out of it). No API key, no
//     search call. Played with a youtube-nocookie embed only on the walk-on, from the stored start time (set while previewing,
//     or the link's ?t=). The embed is shown (200 x 200 minimum, YouTube's rule for embeds), never hidden.
//  3. If the embed can't play (offline, blocked, a phone that won't autoplay it), the walk-on plays your venue's track from
//     its big section instead, and if that can't load either, the old synth stinger.
// Nothing here runs on a throw frame: the walk-on ends (2 s fade) at the first pull or 14 s, whichever is first.
(function () {
  'use strict';
  if (!window.TOPS_S4FLAG) return;
  window.TOPS_MUSIC = true;   // v09's menu loop checks this and stands down
  const LOG = (e, d) => { try { window.TOPS_LOG && TOPS_LOG.log(e, d || {}); } catch (x) {} };
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  // ---------- venue tracks ----------
  // hook: where the track's big section starts (s), used when it stands in for a walk-on song
  const TRACKS = {
    pub: { n: 'The Kauri Arms', file: 'pub', hook: 10 },
    club: { n: 'Club night', file: 'club', hook: 27.7 },
    opens: { n: 'The Opens', file: 'opens', hook: 30 },
    dpnz: { n: 'DPNZ Tour', file: 'dpnz', hook: 63 },
    tt: { n: 'Trans-Tasman', file: 'tt', hook: 25.7 },
    palace: { n: 'The Palace', file: 'palace', hook: 30 }
  };
  const BY_LEVEL = ['pub', 'club', 'opens', 'dpnz', 'tt', 'tt', 'palace'];
  const url = k => { const p = 's3/music/' + TRACKS[k].file + '.mp3', h = (window.TOPS_S3V || {})[p]; return p + (h ? '?v=' + h : ''); };
  const level = () => { try { const k = window.TOPS_S3 && TOPS_S3._circ && TOPS_S3._circ(); if (k && k.level != null) return k.level | 0; } catch (e) {} try { const c = career(); return c ? (c.tier | 0) : 0; } catch (e) { return 0; } };
  const venue = () => BY_LEVEL[Math.max(0, Math.min(6, level()))];
  // your venue first, then the others in a fresh shuffle each time round
  function playlist() { const first = venue(), rest = Object.keys(TRACKS).filter(k => k !== first); for (let i = rest.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0; [rest[i], rest[j]] = [rest[j], rest[i]]; } return [first, ...rest]; }

  // one <audio> element for everything (streamed, nothing decoded into memory). Once a tap has started it, iOS lets it play again
  // later without one, which the walk-on fallback relies on.
  const MP = { el: null, list: [], i: 0, vol: 0, armed: false, mode: 'menu', want: 0, venueAt: null };
  const MAXV = .32;
  function el() {
    if (MP.el) return MP.el; const a = MP.el = new Audio(); a.preload = 'none'; a.volume = 0;
    a.onended = () => { if (MP.mode === 'menu') next(); };
    a.onerror = () => { if (MP.mode === 'menu') setTimeout(next, 3000); else if (MP.mode === 'walk') walkLast(); };
    return a;
  }
  function next() { if (!MP.list.length || MP.i >= MP.list.length - 1) { MP.list = playlist(); MP.i = 0; } else MP.i++; const a = el(); a.src = url(MP.list[MP.i]); a.currentTime = 0; a.play().catch(() => {}); LOG('s4_music', { track: MP.list[MP.i] }); }
  function onMenu() { try { const inMatch = typeof S !== 'undefined' && S && !S.done; return !inMatch && AU.on && !document.hidden && !window.__walkOut && !document.body.classList.contains('s4-cer'); } catch (e) { return false; } }
  ['pointerdown', 'keydown', 'touchstart'].forEach(e => addEventListener(e, () => { MP.armed = true; try { if (MP.mode === 'menu' && onMenu()) { const a = el(); if (!a.src || MP.venueAt !== venue()) { MP.venueAt = venue(); MP.list = []; MP.i = 0; next(); } else if (a.paused) a.play().catch(() => {}); } } catch (x) {} }, { passive: true }));
  setInterval(() => {
    try {
      if (!MP.armed || MP.mode !== 'menu') return; const want = onMenu();
      // the venue changed (a promotion, a new career): start that venue's track at the next menu
      if (want && MP.venueAt !== venue()) { MP.venueAt = venue(); MP.list = []; MP.i = 0; next(); }
      const a = el(); if (want && a.paused && a.src) a.play().catch(() => {});
      MP.vol += want ? .04 : -.08; MP.vol = Math.max(0, Math.min(MAXV, MP.vol)); a.volume = MP.vol; if (!want && MP.vol <= 0 && !a.paused) a.pause();
    } catch (e) {}
  }, 150);

  // ---------- walk-on songs ----------
  // official uploads on the artist's or label's own channel (checked 29 Nov: all 41 allow embedding). The last number is where
  // the walk-on starts (s): just before the video's 'most replayed' peak on YouTube, which is the chorus or the drop people skip to
  // (Titanium has no replay data, so it starts from the top). Anyone can move it while previewing.
  const MOODS = [['arena', 'Arena anthems'], ['sing', 'Pub singalongs'], ['rock', 'Rock & indie'], ['beats', 'Dance & hip-hop'], ['good', 'Feel-good'], ['kiwi', 'Kiwi classics']];
  const SONGS = [
    ['0J2QdDbelmY', 'Seven Nation Army', 'The White Stripes', 'arena', 10], ['FiOpY6YtolI', 'Chase the Sun', 'Planet Funk', 'arena', 150],
    ['nm6DO_7px1I', 'The Power', 'SNAP!', 'arena', 10], ['JRfuAukYTKg', 'Titanium', 'David Guetta ft. Sia', 'arena', 0],
    ['R7xbhKIiw4Y', 'Greenlight', 'Pitbull ft. Flo Rida & LunchMoney Lewis', 'arena', 123], ['y6120QOlsfU', 'Sandstorm', 'Darude', 'arena', 181],
    ['p3l7fgvrEKM', 'Freed from Desire', 'GALA', 'arena', 43], ['btPJPFnesV4', 'Eye of the Tiger', 'Survivor', 'arena', 74],
    ['v2AC41dglnM', 'Thunderstruck', 'AC/DC', 'arena', 27], ['L8tb7ffIsyg', 'Kernkraft 400 (Stadium Remix)', 'Zombie Nation', 'arena', 114],
    ['4F_RCWVoL4s', 'Sweet Caroline', 'Neil Diamond', 'sing', 54], ['gGdGFtwCNBE', 'Mr. Brightside', 'The Killers', 'sing', 55],
    ['r8OipmKFDeM', "Don't Look Back in Anger", 'Oasis', 'sing', 12], ['2H5uWRjFsGc', 'Tubthumping', 'Chumbawamba', 'sing', 9],
    ['A_MjCqQoLLA', 'Hey Jude', 'The Beatles', 'sing', 52], ['lDK9QqIzhwk', "Livin' on a Prayer", 'Bon Jovi', 'sing', 78],
    ['6hzrDeceEKc', 'Wonderwall', 'Oasis', 'sing', 26], ['9f06QZCVUHg', "Summer of '69", 'Bryan Adams', 'sing', 15],
    ['ZHwVBirqD2s', "I'm Still Standing", 'Elton John', 'sing', 34], ['KwIe_sjKeAY', 'Our House', 'Madness', 'sing', 66],
    ['hamKl-su8PE', 'I Predict a Riot', 'Kaiser Chiefs', 'rock', 45], ['SSbBvKaM6sk', 'Song 2', 'Blur', 'rock', 5],
    ['0qanF-91aJo', 'Paranoid', 'Black Sabbath', 'rock', 7], ['129kuDCQtHs', 'Dancing in the Dark', 'Bruce Springsteen', 'rock', 62],
    ['6JCLY0Rlx6Q', 'Shut Up and Dance', 'WALK THE MOON', 'rock', 18], ['IPXIgEAGe4U', 'High Hopes', 'Panic! At The Disco', 'rock', 69],
    ['aiO6IfzsgAc', 'Discoland (live at Hampden)', 'Gerry Cinnamon', 'rock', 36],
    ['jrL_LzX5wv4', 'Jump Around', 'House of Pain', 'beats', 9], ['YVkUvmDQ3HY', 'Without Me', 'Eminem', 'beats', 93],
    ['dSDbwfXX5_I', "I Don't Wanna Wait", 'David Guetta & OneRepublic', 'beats', 45], ['5dbEhBKGOtY', 'Play Hard', 'David Guetta ft. Ne-Yo & Akon', 'beats', 25],
    ['2zNSgSzhBfM', "Can't Hold Us", 'Macklemore & Ryan Lewis ft. Ray Dalton', 'beats', 74], ['iLBBRuVDOo4', 'Astronomia', 'Vicetone & Tony Igy', 'beats', 14],
    ['HgzGwKwLmgM', "Don't Stop Me Now", 'Queen', 'good', 30], ['aQUlA8Hcv4s', 'Mr. Blue Sky', 'Electric Light Orchestra', 'good', 28],
    ['HNBCVM4KbUM', 'Three Little Birds', 'Bob Marley & The Wailers', 'good', 8], ['dW66keO8Iew', 'Red Light Spells Danger', 'Billy Ocean', 'good', 24],
    ['OU4oftCa4hM', 'Slice of Heaven', 'Dave Dobbyn with Herbs', 'kiwi', 51], ['C2cMG33mWVY', 'How Bizarre', 'OMC', 'kiwi', 32],
    ['LFasFq4GJYM', 'Royals', 'Lorde', 'kiwi', 127], ['eTTqpwOcUzs', 'Poi E', 'Patea Maori Club', 'kiwi', 10]
  ].map(([id, title, artist, mood, t]) => ({ id, title, artist, mood, t: t || 0 }));
  // the lads' own walk-ons (v08's file tracks) stay on offer
  const LADS = [['leerap', 'Rap', 'Lee'], ['energy', 'Walk-On Energy', 'Lee'], ['lounge', 'Late-night Lounge', 'Lee']];

  // a YouTube link (watch, youtu.be, shorts, embed, live, music., m.) -> {id, t}; a bare 11-char ID works too
  function parseLink(s) {
    s = String(s || '').trim(); if (!s) return null;
    if (/^[\w-]{11}$/.test(s)) return { id: s, t: 0 };
    let u; try { u = new URL(/^https?:/i.test(s) ? s : 'https://' + s); } catch (e) { return null; }
    const host = u.hostname.replace(/^(www|m|music)\./, '');
    let id = null;
    if (host === 'youtu.be') id = u.pathname.split('/')[1];
    else if (/^youtube(-nocookie)?\.com$/.test(host)) { id = u.searchParams.get('v'); if (!id) { const m = u.pathname.match(/^\/(shorts|embed|live|v)\/([\w-]{11})/); if (m) id = m[2]; } }
    if (!id || !/^[\w-]{11}$/.test(id)) return null;
    const tt = u.searchParams.get('t') || u.searchParams.get('start') || (u.hash.match(/t=([\dhms]+)/) || [])[1];
    return { id, t: toSecs(tt) };
  }
  function toSecs(v) { if (!v) return 0; if (/^\d+$/.test(v)) return +v; const m = String(v).match(/^(?:(\d+)h)?(?:(\d+)m)?(?:(\d+)s)?$/); return m ? (+(m[1] || 0)) * 3600 + (+(m[2] || 0)) * 60 + (+(m[3] || 0)) : 0; }
  const fmt = s => { s = Math.max(0, s | 0); return (s / 60 | 0) + ':' + String(s % 60).padStart(2, '0'); };

  // the IFrame API, loaded once (from the hub when a song is picked, so it's ready at the walk-on)
  let YTP = null;
  function ytApi() {
    if (window.YT && YT.Player) return Promise.resolve(YT);
    if (YTP) return YTP;
    YTP = new Promise((res, rej) => { const prev = window.onYouTubeIframeAPIReady; window.onYouTubeIframeAPIReady = () => { try { prev && prev(); } catch (e) {} res(YT); };
      const s = document.createElement('script'); s.src = 'https://www.youtube.com/iframe_api'; s.async = true; s.onerror = () => { YTP = null; rej(new Error('yt api')); }; document.head.appendChild(s);
      setTimeout(() => rej(new Error('yt api timeout')), 8000); });
    return YTP;
  }
  function makePlayer(host, id, start, ev) {
    return ytApi().then(YT => new Promise((res, rej) => {
      const div = document.createElement('div'); host.innerHTML = ''; host.appendChild(div);
      const p = new YT.Player(div, { videoId: id, host: 'https://www.youtube-nocookie.com', width: '100%', height: '100%',
        playerVars: { start: start | 0, autoplay: 1, controls: 0, playsinline: 1, rel: 0, modestbranding: 1, fs: 0, disablekb: 1, iv_load_policy: 3 },
        events: { onReady: e => { try { e.target.setVolume(85); e.target.playVideo(); } catch (x) {} res(p); }, onStateChange: e => ev && ev.state && ev.state(e.data, p), onError: e => { ev && ev.error && ev.error(e.data); rej(new Error('yt ' + e.data)); } } });
    }));
  }

  // ---------- the walk-on ----------
  // W.pick: what's playing ({id,t,title,artist} or null for the house track); W.who: whose walk-on (null = yours)
  const W = { tok: 0, p: null, card: null, t0: 0, max: 14000, fb: false };
  function walkCSS() {
    if (document.getElementById('s4MusicCss')) return; const st = document.createElement('style'); st.id = 's4MusicCss'; st.textContent = `
    #s4Walk{position:fixed;left:12px;bottom:calc(186px + env(safe-area-inset-bottom,0px));z-index:2147482000;width:212px;padding:6px 6px 9px;background:rgba(10,15,16,.94);border:1px solid var(--ah-line,#34413F);border-radius:12px;box-shadow:0 12px 32px rgba(0,0,0,.55);color:var(--ah-text,#EDECE5);font:600 12px/1.25 Manrope,system-ui,sans-serif;opacity:0;transform:translateY(10px);transition:opacity .35s,transform .45s cubic-bezier(.2,.9,.2,1);pointer-events:none;visibility:visible!important}
    #s4Walk.on{opacity:1;transform:none;pointer-events:auto}#s4Walk .yt{width:200px;height:200px;border-radius:8px;overflow:hidden;background:#000}#s4Walk .yt iframe{width:200px;height:200px;border:0;display:block}
    #s4Walk small{display:block;margin:7px 2px 0;font:700 11px/1 "Barlow Condensed","Arial Narrow",sans-serif;letter-spacing:.22em;text-transform:uppercase;color:var(--acc,#e8382c)}#s4Walk b{display:block;margin:3px 2px 0;font:800 17px/1.05 "Barlow Condensed","Arial Narrow",sans-serif;text-transform:uppercase;letter-spacing:.02em;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}#s4Walk i{display:block;margin:2px 2px 0;font-style:normal;color:var(--ah-muted,#9AA7A5);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
    #s4Walk.house .yt{display:none}#s4Walk.house{width:auto;min-width:190px;max-width:240px;padding:10px 16px 12px 14px;border-left:3px solid var(--acc,#e8382c)}#s4Walk.house small{margin-top:0}
    #s4Walk small{display:flex;align-items:center;gap:7px}#s4Walk .eq{display:inline-flex;align-items:flex-end;gap:2px;height:10px}#s4Walk .eq i{display:block;width:3px;height:100%;background:var(--acc,#e8382c);border-radius:1px;transform-origin:bottom;animation:s4eq .9s ease-in-out infinite}#s4Walk .eq i:nth-child(2){animation-delay:-.3s}#s4Walk .eq i:nth-child(3){animation-delay:-.6s}
    @keyframes s4eq{0%,100%{transform:scaleY(.3)}50%{transform:scaleY(1)}}@media (prefers-reduced-motion:reduce){#s4Walk .eq i{animation:none;transform:scaleY(.7)}}
    /* the overlays that hide the rest of the page (tc walk-on, S4 ceremony) leave this up: an embed that's playing must be seen */
    body.tc-walking #s4Walk#s4Walk#s4Walk#s4Walk,body.tc-oppwalk #s4Walk#s4Walk#s4Walk#s4Walk,body.s4-cer #s4Walk#s4Walk#s4Walk#s4Walk{visibility:visible!important}
    /* desktop: over the camera view on the right, under the heart-rate strip, never on the board */
    body.feel-desk #s4Walk{left:auto;right:28px;bottom:auto;top:132px}
    body.tc-walking #s4Walk,body.tc-oppwalk #s4Walk{left:auto;right:12px;bottom:auto;top:calc(9vh + 44px)}
    @media (max-height:560px){#s4Walk{bottom:auto;top:12px}}`; document.head.appendChild(st);
  }
  const labelFor = (pick, who) => who ? (who + "'s walk-on") : 'Walk-on';
  const EQ = '<span class="eq" aria-hidden="true"><i></i><i></i><i></i></span>';
  // pick: {id, t, title, artist} for a YouTube song, null for the house track. who: a mate's name online (null = you)
  function walkStart(pick, who, maxMs) {
    const tok = ++W.tok, v = venue(); walkCSS(); W.t0 = performance.now(); W.max = maxMs || 14000; W.fb = false; W.who = who || null;
    try { if (W.p) { W.p.destroy(); } } catch (e) {} W.p = null;
    let card = document.getElementById('s4Walk'); if (!card) { card = document.createElement('div'); card.id = 's4Walk'; document.body.appendChild(card); }
    W.card = card;
    if (pick && pick.id && navigator.onLine !== false) {
      card.className = ''; card.innerHTML = `<div class="yt"></div><small>${EQ}${esc(labelFor(pick, who))}</small><b>${esc(pick.title || 'Their song')}</b><i>${esc(pick.artist || '')}</i>`;
      requestAnimationFrame(() => card.classList.add('on'));
      let playing = false, guard = 0;
      // the song plays only if the player reports PLAYING (the documented state) within 3 s. Anything else — a phone that won't
      // autoplay it, an error, offline, or YouTube showing an ad first (it does on most official videos) — and the player is
      // closed and the venue's house track plays instead. Nothing here inspects, skips or mutes an ad: we just don't play the video.
      const fail = why => { if (tok !== W.tok || playing) return; clearTimeout(guard); LOG('s4_walk_fallback', { why: String(why).slice(0, 40) });
        try { W.p && W.p.destroy(); } catch (e) {} W.p = null; houseCard(card, v, who); walkHouse(v); };
      guard = setTimeout(() => fail('no play in 3 s'), 3000);
      makePlayer(card.querySelector('.yt'), pick.id, pick.t || 0, {
        state: (s) => { if (s === 1 && tok === W.tok && !playing) { playing = true; clearTimeout(guard); LOG('s4_walk_yt', { id: pick.id, ms: Math.round(performance.now() - W.t0) }); } },
        error: c => fail('yt error ' + c) })
        .then(p => { if (tok !== W.tok) { try { p.destroy(); } catch (e) {} return; } W.p = p; })
        .catch(e => fail(e.message));
    } else { houseCard(card, v, who); requestAnimationFrame(() => card.classList.add('on')); walkHouse(v); }
  }
  function houseCard(card, v, who) { try { const sp = document.querySelector('#tcWalk .tc-wk-ban span[data-s4]'); if (sp) sp.textContent = '♪ ' + TRACKS[v].n; } catch (e) {} card.className = 'house' + (card.classList.contains('on') ? ' on' : ''); card.innerHTML = `<small>${EQ}${esc(labelFor(null, who))}</small><b>${esc(TRACKS[v].n)}</b><i>Venue house track</i>`; }
  // the stand-in: your venue's track from its big section, on the menu's audio element (already started by a tap, so a phone lets it play)
  function walkHouse(v) {
    W.fb = true; const a = el(), u = url(v); MP.mode = 'walk'; a.volume = 0; MP.walkVol = 0;
    // seek only once the file's length is known (a seek before that is dropped), and check it took
    const go = () => { try { a.currentTime = TRACKS[v].hook; } catch (e) {} a.play().then(() => { if (MP.mode !== 'walk') return; MP.walkVol = .7; if (a.currentTime < TRACKS[v].hook - 2) try { a.currentTime = TRACKS[v].hook; } catch (e) {} }).catch(() => walkLast()); };
    if (a.src && a.src.endsWith(u) && a.readyState >= 1) go(); else { a.addEventListener('loadedmetadata', go, { once: true }); a.src = u; a.load(); }
  }
  function walkLast() { try { if (MP.mode !== 'walk') return; MP.mode = 'walk-synth'; window.TOPS_walk && TOPS_walk.playWalk('stadium'); LOG('s4_walk_synth', {}); } catch (e) {} }
  function houseStop(ms) { MP.walkVol = 0; setTimeout(() => { if (MP.mode === 'walk' || MP.mode === 'walk-synth') { try { el().pause(); } catch (e) {} MP.mode = 'menu'; MP.vol = 0; MP.venueAt = null; } }, ms); }
  function walkStop(ms, why) {
    W.why = why || 'stop'; const tok = ++W.tok, p = W.p, card = W.card; W.p = null; W.card = null; const fadeMs = ms == null ? 2000 : ms;
    if (card) { card.classList.remove('on'); setTimeout(() => { if (tok === W.tok && card.parentNode) card.remove(); }, Math.max(500, fadeMs)); }
    if (p) { let k = 0; const steps = Math.max(1, fadeMs / 100 | 0); const iv = setInterval(() => { k++; try { p.setVolume(Math.max(0, 85 * (1 - k / steps))); } catch (e) {} if (k >= steps) { clearInterval(iv); try { p.destroy(); } catch (e) {} } }, 100); }
    if (MP.mode === 'walk' || MP.mode === 'walk-synth') houseStop(fadeMs);
  }
  // the fallback's volume ramp (the menu ramp owns the element only in 'menu' mode)
  setInterval(() => { try { if (MP.mode !== 'walk') return; const a = el(), tgt = AU.on ? (MP.walkVol || 0) : 0; a.volume = Math.max(0, Math.min(1, a.volume + Math.sign(tgt - a.volume) * Math.min(.06, Math.abs(tgt - a.volume)))); } catch (e) {} }, 80);
  const myPick = () => save.walkon === 'yt' && save.walkYT && save.walkYT.id ? save.walkYT : null;
  // when: the moment v08 starts the walk-on music (the intro card of a Career match, Club and up). It ends at the first pull,
  // after 14 s, or with the match. Lee's file tracks still go through v08.
  if (typeof introCard === 'function') {
    const _ic = introCard; introCard = function (p0, p1, opts) {
      const r = _ic.apply(this, arguments);
      try { if ((save.walkon === 'yt' || save.walkon === 'venue') && opts && opts.mode === 'career' && !opts.practice && (opts.tier | 0) >= 1 && AU.on) walkStart(myPick(), null); } catch (e) { console.warn('s4 walk', e); }
      return r;
    };
  }
  setInterval(() => { try { if (!W.card) return; const t = performance.now() - W.t0, pull = typeof S !== 'undefined' && S && S.pulling && S.cur === 0; if (pull || (typeof S !== 'undefined' && S && S.done) || t > W.max) walkStop(pull ? 1200 : 2000, pull ? 'pull' : t > W.max ? 'max' : 'done'); } catch (e) {} }, 200);
  if (typeof showHub === 'function') { const _sh = showHub; showHub = function () { try { stopPrev(); } catch (e) {} if (W.card || W.p) walkStop(300, 'hub'); const r = _sh.apply(this, arguments); try { if (myPick()) setTimeout(() => ytApi().catch(() => {}), 1500); } catch (e) {} return r; }; }
  // the walk-on banner (tc/core.js) names the song
  new MutationObserver(() => { try { const ban = document.querySelector('#tcWalk .tc-wk-ban'); if (!ban || ban.querySelector('span') || ban.dataset.s4) return; ban.dataset.s4 = '1'; const pk = myPick(); const t = W.fb || !pk ? (save.walkon === 'venue' || pk ? TRACKS[venue()].n : null) : pk.title; if (t) { const sp = document.createElement('span'); sp.dataset.s4 = '1'; sp.textContent = '♪ ' + t; ban.appendChild(sp); } } catch (e) {} }).observe(document.body, { childList: true });
  // online: your song goes out with your seat ('yt:<id>:<start>'; a game without ?s4=1 ignores it, as v08 finds no such track),
  // and a mate's song plays on your screen as they step up for the bull
  if (typeof mpMeta === 'function') { const _mm = mpMeta; mpMeta = function () { const m = _mm.apply(this, arguments); try { const pk = myPick(); if (m && pk) m.walk = 'yt:' + pk.id + ':' + (pk.t | 0); } catch (e) {} return m; }; }
  const encWalk = () => { const pk = myPick(); return pk ? 'yt:' + pk.id + ':' + (pk.t | 0) : null; };
  // the host's own seat in the match start reads save.walkon directly (game4 / v10), so put the song in there too
  if (typeof netSend === 'function') { const _ns = netSend; netSend = function (t, m) { try { if (t === 'start' && m && Array.isArray(m.players) && typeof NET !== 'undefined') { const me = m.players.find(p => p.key === NET.myId), e = encWalk(); if (me && e && me.walk === 'yt') me.walk = e; } } catch (e) {} return _ns.apply(this, arguments); }; }
  if (window.TOPS_walk) {
    const _pw = TOPS_walk.playWalk, _sw = TOPS_walk.stopWalk;
    TOPS_walk.playWalk = function (id) {
      const m = /^yt:([\w-]{11}):(\d+)$/.exec(String(id || ''));
      if (!m && id !== 'venue' && id !== 'yt') { return _pw.apply(this, arguments); }
      // your own Career walk-on is started by the introCard wrapper above (v08 also asks here for it: ignore that); this path is
      // the online bull-off, where each player's song plays as they step up
      const online = typeof S !== 'undefined' && S && S.online; if (!online) return;
      try { _sw(); } catch (e) {}
      try { const who = (S && S.online && S.cur !== 0 && S.p && S.p[S.cur]) ? (S.p[S.cur].disp || S.p[S.cur].name) : null; const known = m && SONGS.find(s => s.id === m[1]);
        const mine = !who && myPick();
        const pk = m ? { id: m[1], t: +m[2], title: known ? known.title : (mine ? mine.title : 'Their song'), artist: known ? known.artist : (mine ? mine.artist : 'From YouTube') } : (id === 'yt' && mine ? mine : null);
        if (AU.on) walkStart(pk, who, 7000); } catch (e) { console.warn('s4 walk mp', e); }
    };
    TOPS_walk.stopWalk = function () { try { if (W.card) walkStop(800, 'stopWalk'); } catch (e) {} return _sw.apply(this, arguments); };
  }

  // ---------- the creator: a Walk-on step ----------
  const C = { mood: 'all', prev: null, prevTok: 0, err: '', loading: false, lads: false, own: false };
  function creatorCSS() {
    if (document.getElementById('s4WalkCss')) return; const st = document.createElement('style'); st.id = 's4WalkCss'; st.textContent = `
    .s4w{display:flex;flex-direction:column;gap:12px;font-family:var(--body,Manrope,sans-serif)}
    .s4w-now{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:3px 12px;align-items:center;padding:12px 14px 14px;border-radius:12px;background:var(--ah-surf,#192426);border:1px solid var(--ah-line,#34413F);scroll-margin-top:8px}
    .s4w-now small{grid-column:1/-1;font:700 12px/1 var(--display);letter-spacing:.2em;text-transform:uppercase;color:var(--acc,#e8382c)}
    .s4w-now b{font:800 22px/1.05 var(--display);text-transform:uppercase;color:var(--ah-text,#EDECE5);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
    .s4w-now i{grid-column:1;font-style:normal;color:#b9c3c1;font-size:13px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
    .s4w-now>.s4w-btn{grid-row:2/4;grid-column:2}
    .s4w-now .s4w-pv{grid-column:1/-1;margin-top:10px}
    .s4w-st{grid-column:1/-1;display:flex;flex-wrap:wrap;align-items:center;gap:8px;margin-top:10px;color:#b9c3c1;font-size:13px}.s4w-st span{flex:1 1 100%}:is(#creator,#walkSec) .s4w-st .s4w-btn{flex:1 1 0;min-width:0;padding:0 10px;min-height:42px;font-size:13px}.s4w-st span b{font:800 16px var(--body,Manrope,sans-serif);color:var(--ah-text,#EDECE5);text-transform:none;margin-left:4px}
    .s4w-note{grid-column:1/-1;margin:10px 0 0;padding-top:10px;border-top:1px solid var(--ah-line,#34413F);color:#b9c3c1;font-size:13px;line-height:1.45}
    :is(#creator,#walkSec) .s4w-btn{min-height:44px;padding:0 18px;border-radius:999px;border:1px solid rgba(237,236,229,.24);border-bottom-width:1px;background:var(--ah-raised,#263335);color:var(--ah-text,#EDECE5);font:800 14px var(--body,Manrope,sans-serif);letter-spacing:0;text-transform:none;cursor:pointer;white-space:nowrap}
    :is(#creator,#walkSec) .s4w-btn.pri{background:var(--acc,#e8382c);border-color:var(--acc,#e8382c);color:#fff}:is(#creator,#walkSec) .s4w-btn:disabled{opacity:.4;cursor:default}
    .s4w-pv{width:100%;aspect-ratio:16/9;min-height:200px;border-radius:10px;overflow:hidden;background:#000}.s4w-pv:empty{display:none}.s4w-pv iframe{width:100%;height:100%;border:0;display:block}
    .s4w-h{margin:6px 0 -2px;font:700 12px/1 var(--display);letter-spacing:.2em;text-transform:uppercase;color:#b9c3c1}
    .s4w-moods{display:flex;gap:8px;overflow-x:auto;margin:0 -2px;padding:2px;scrollbar-width:none;-webkit-mask-image:linear-gradient(90deg,#000 90%,transparent);mask-image:linear-gradient(90deg,#000 90%,transparent)}.s4w-moods::-webkit-scrollbar{display:none}
    .s4w-moods button{flex:0 0 auto;min-height:44px;padding:0 16px;border-radius:999px;border:1px solid rgba(237,236,229,.18);background:var(--ah-surf,#192426);color:var(--ah-text,#EDECE5);font:700 13px var(--body,Manrope,sans-serif);white-space:nowrap;cursor:pointer}.s4w-moods button:last-child{margin-right:32px}
    .s4w-moods button[aria-pressed=true]{background:var(--acc,#e8382c);color:#fff;border-color:var(--acc,#e8382c)}
    .s4w-list{display:flex;flex-direction:column;border-radius:12px;border:1px solid var(--ah-line,#34413F);background:var(--ah-surf,#192426);overflow:hidden}
    .s4w-list>button{display:grid;grid-template-columns:minmax(0,1fr) 28px;align-items:center;gap:2px 12px;min-height:56px;padding:8px 14px;border:0;border-bottom:1px solid var(--ah-line,#34413F);background:transparent;color:var(--ah-text,#EDECE5);text-align:left;cursor:pointer;font-family:var(--body,Manrope,sans-serif)}
    .s4w-list>button:last-child{border-bottom:0}.s4w-list>button b{font:700 15px/1.25 var(--body,Manrope,sans-serif);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.s4w-list>button i{grid-column:1;font-style:normal;font-size:13px;color:#b9c3c1;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
    .s4w-list>button em{grid-row:1/3;grid-column:2;justify-self:end;display:grid;place-items:center;width:26px;height:26px;border-radius:50%;font-style:normal;font:800 14px/1 var(--body,Manrope,sans-serif);color:transparent}
    .s4w-list>button[aria-pressed=true]{background:rgba(232,56,44,.1)}.s4w-list>button[aria-pressed=true] em{background:var(--acc,#e8382c);color:#fff}
    .s4w-list>button.pin{background:rgba(255,255,255,.025)}.s4w-list>button.pin[aria-pressed=true]{background:rgba(232,56,44,.1)}
    .s4w-list>button.own b{color:var(--ah-text,#EDECE5)}.s4w-list>button.own em{color:var(--ah-text,#EDECE5);font-size:20px;font-weight:600}
    .s4w-own{display:flex;flex-direction:column;gap:8px;padding:10px 14px 14px;border-bottom:1px solid var(--ah-line,#34413F);background:rgba(255,255,255,.025)}
    .s4w-link{display:flex;gap:8px}.s4w-link input{flex:1;min-width:0;min-height:44px;padding:0 14px;border-radius:10px;border:1px solid var(--ah-line,#34413F);background:#0b1112;color:var(--ah-text,#EDECE5);font:500 15px var(--body,Manrope,sans-serif)}
    .s4w-err{color:#ff9a8f;font-size:13px;line-height:1.4}.s4w-err:empty{display:none}.s4w-err:not(:empty)+.s4w-help{display:none}.s4w-help{margin:0;color:#b9c3c1;font-size:13px;line-height:1.45}
    #walkSec .s4w-now{margin-top:8px}#walkSec .s4w-now b{white-space:normal;font-size:19px}#walkSec .s4w-now i{white-space:normal}
    #cxSteps button{white-space:nowrap;letter-spacing:.08em;padding-left:2px;padding-right:2px}
    /* the Walk-on step on a phone: a shorter character preview (it doesn't help pick a song), Save always in reach */
    @media (max-width:900px){#creator.s4-walk .cx-main{grid-template-rows:96px minmax(0,1fr)!important}#creator.s4-walk .cx-hint{display:none}#creator.s4-walk .s4w{padding-bottom:12px}#creator.s4-walk .cx-foot{position:sticky;bottom:0;z-index:3;margin:0 -2px;padding:16px 2px max(4px,env(safe-area-inset-bottom,0px));background:linear-gradient(rgba(5,7,10,0),rgba(5,7,10,.97) 28%)}}`; document.head.appendChild(st);
  }
  function current() { if (save.walkon === 'yt' && save.walkYT) return { kind: 'yt', ...save.walkYT }; const l = LADS.find(x => x[0] === save.walkon); if (l) return { kind: 'lads', id: l[0], title: l[1], artist: l[2] }; return { kind: 'venue', title: TRACKS[venue()].n, artist: 'Venue house track' }; }
  // Your walk-on: the one place you manage what's picked (preview, start time); the catalogue below is only for choosing
  function nowCard(cur) {
    const yt = cur.kind === 'yt';
    return `<div class="s4w-now"><small>Your walk-on</small><b>${esc(cur.title)}</b>${cur.kind === 'venue' ? '' : `<button type="button" class="s4w-btn pri" data-act="preview">Preview</button>`}<i>${esc(cur.artist || '')}</i>`
      + (yt ? `<div class="s4w-pv" id="s4wPv"></div><div class="s4w-st"><span>Start time<b data-st>${fmt(cur.t || 0)}</b></span><button type="button" class="s4w-btn" data-act="setstart" disabled>Set start here</button><button type="button" class="s4w-btn" data-act="zero" ${cur.t ? '' : 'disabled'}>Reset to 0:00</button></div>` : '')
      + `<p class="s4w-note">${yt ? "Your song plays when YouTube allows it. Otherwise your venue's house track takes over." : cur.kind === 'venue' ? 'Changes with your venue as you move up.' : 'One of the lads’ own tracks.'}</p></div>`;
  }
  function renderWalk(sec) {
    creatorCSS(); stopPrev(true); const cur = current(), all = C.mood === 'all';
    const list = C.mood === 'lads' ? [] : SONGS.filter(s => all || s.mood === C.mood);
    const row = (attrs, on, title, sub, cls) => `<button type="button" ${attrs}${cls ? ` class="${cls}"` : ''} aria-pressed="${on}"><b>${esc(title)}</b><i>${esc(sub)}</i><em aria-hidden="true">✓</em></button>`;
    let rows = row('data-house="1"', cur.kind === 'venue', 'Venue house track', TRACKS[venue()].n + ', changes as you move up', 'pin')
      + `<button type="button" class="own pin" data-act="own" aria-expanded="${!!C.own}"><b>Use your own YouTube link</b><i>Add a YouTube video link</i><em aria-hidden="true">${C.own ? '–' : '+'}</em></button>`
      + (C.own ? `<div class="s4w-own"><div class="s4w-link"><input type="url" inputmode="url" id="s4wLink" aria-label="YouTube link" placeholder="youtube.com/watch?v=… or youtu.be/…" autocomplete="off" enterkeyhint="go"><button type="button" class="s4w-btn pri" data-act="link">Add track</button></div><div class="s4w-err" id="s4wErr" role="alert">${esc(C.err)}</div><p class="s4w-help">In YouTube, tap Share, then Copy link, and paste it here.</p></div>` : '');
    if (C.mood === 'lads') rows += LADS.map(([id, t, a]) => row(`data-lads="${id}"`, save.walkon === id, t, a)).join('');
    else rows += list.map(s => row(`data-song="${s.id}"`, cur.kind === 'yt' && cur.id === s.id, s.title, s.artist)).join('');
    sec.innerHTML = `<div class="s4w">${nowCard(cur)}
      ${C.own ? '' : `<div class="s4w-err" id="s4wErr" role="alert">${esc(C.err)}</div>`}
      <div class="s4w-h">Choose your track</div>
      <div class="s4w-moods" role="group" aria-label="Moods">${[['all', 'All'], ...MOODS, ['lads', 'From the lads']].map(([k, n]) => `<button type="button" data-mood="${k}" aria-pressed="${C.mood === k}">${n}</button>`).join('')}</div>
      <div class="s4w-list">${rows}</div>
      <p class="s4w-help">Your walk-on plays at Club level and above, and in online matches. If your song is unavailable, you'll hear the venue's house track.</p></div>`;
    const lk = sec.querySelector('#s4wLink'); if (lk) lk.onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); useLink(sec); } };
    sec.onclick = ev => {
      const b = ev.target.closest('button'); if (!b || b.disabled) return;
      if (b.dataset.mood) { C.mood = b.dataset.mood; C.err = ''; renderWalk(sec); try { sec.querySelector(`[data-mood="${C.mood}"]`).scrollIntoView({ block: 'nearest', inline: 'nearest' }); } catch (e) {} return; }
      if (b.dataset.song) { const s = SONGS.find(x => x.id === b.dataset.song); if (cur.kind === 'yt' && save.walkYT && save.walkYT.id === s.id) { togglePreview(sec); return; } pick({ id: s.id, t: s.t || 0, title: s.title, artist: s.artist }, sec); return; }
      if (b.dataset.lads) { save.walkon = b.dataset.lads; save.walkYT = null; persist(); C.err = ''; renderWalk(sec); ladsPlay(sec); return; }
      if (b.dataset.house) { save.walkon = 'venue'; save.walkYT = null; persist(); C.err = ''; renderWalk(sec); return; }
      const act = b.dataset.act;
      if (act === 'own') { C.own = !C.own; C.err = ''; renderWalk(sec); if (C.own) { const i = sec.querySelector('#s4wLink'); try { i.focus({ preventScroll: true }); i.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); } catch (e) {} } return; }
      if (act === 'preview') { togglePreview(sec); return; }
      if (act === 'setstart' && C.prev && C.song && save.walkYT) { try { save.walkYT.t = Math.max(0, Math.floor(C.prev.getCurrentTime())); persist(); sec.querySelector('[data-st]').textContent = fmt(save.walkYT.t); sec.querySelector('[data-act=zero]').disabled = !save.walkYT.t; LOG('s4_walk_start', { t: save.walkYT.t }); } catch (e) {} return; }
      if (act === 'zero' && save.walkYT) { save.walkYT.t = 0; persist(); sec.querySelector('[data-st]').textContent = fmt(0); b.disabled = true; try { C.prev && C.prev.seekTo(0, true); } catch (e) {} return; }
      if (act === 'link') useLink(sec);
    };
  }
  function useLink(sec) {
    const r = parseLink(sec.querySelector('#s4wLink').value);
    if (!r) { C.err = 'Enter a YouTube video link. In YouTube, tap Share, then Copy link.'; const e = sec.querySelector('#s4wErr'); if (e) e.textContent = C.err; return; }
    C.err = ''; C.own = false; const known = SONGS.find(x => x.id === r.id);
    pick({ id: r.id, t: r.t || (known && known.t) || 0, title: known ? known.title : 'Your song', artist: known ? known.artist : 'From YouTube', custom: !known }, sec);
  }
  // picking a song: it becomes Your walk-on, and its preview starts there (scrolled into view)
  function pick(p, sec) { save.walkon = 'yt'; save.walkYT = p; persist(); C.err = ''; LOG('s4_walk_pick', { id: p.id, custom: !!p.custom }); renderWalk(sec); try { sec.querySelector('.s4w-now').scrollIntoView({ block: 'start', behavior: 'smooth' }); } catch (e) {} preview(p.id, p.t || 0, sec); }
  function ladsPlay(sec) { try { audioInit && audioInit(); } catch (e) {} try { TOPS_walk.playWalk(save.walkon); } catch (e) {} C.lads = true; const b = sec.querySelector('[data-act=preview]'); if (b) b.textContent = 'Stop'; }
  function togglePreview(sec) {
    const b = sec.querySelector('[data-act=preview]'), cur = current();
    if (C.prev || C.loading || C.lads) { stopPrev(); if (b) b.textContent = 'Preview'; return; }
    if (cur.kind === 'yt') preview(cur.id, cur.t || 0, sec); else if (cur.kind === 'lads') ladsPlay(sec);
  }
  function stopPrev(keepDom) {
    C.prevTok++; C.loading = false; C.song = false; try { C.prev && C.prev.destroy(); } catch (e) {} C.prev = null;
    if (C.lads) { C.lads = false; try { TOPS_walk.stopWalk(); } catch (e) {} }
    if (!keepDom) { const pv = document.getElementById('s4wPv'); if (pv) pv.innerHTML = ''; const s2 = document.querySelector('.s4w [data-act=setstart]'); if (s2) s2.disabled = true; }
  }
  const showErr = sec => { const e = sec.querySelector('#s4wErr'); if (e) e.textContent = C.err; const pb = sec.querySelector('[data-act=preview]'); if (pb) pb.textContent = 'Preview'; };
  function preview(id, t, sec) {
    stopPrev(); const tok = ++C.prevTok, host = sec.querySelector('#s4wPv'); if (!host) return; C.loading = true; MP.armed = true; try { MP.vol = 0; el().pause(); } catch (e) {}
    host.innerHTML = '<div style="height:100%;display:grid;place-items:center;color:#b9c3c1;font:600 13px Manrope,sans-serif">Loading…</div>';
    const b = sec.querySelector('[data-act=preview]'); if (b) b.textContent = 'Stop';
    makePlayer(host, id, t, {
      state: (s, p) => { if (tok !== C.prevTok) return; C.song = s === 1 || (s === 2 && C.song); const s2 = sec.querySelector('[data-act=setstart]'); if (s2) s2.disabled = !C.song; if (s !== 1) return;
        // a pasted link: name it from the video itself once it plays
        if (save.walkYT && save.walkYT.custom && save.walkYT.id === id) { try { const d = p.getVideoData(); if (d && d.title) { save.walkYT.title = d.title; save.walkYT.artist = d.author || 'From YouTube'; persist(); const nb = sec.querySelector('.s4w-now b'), ni = sec.querySelector('.s4w-now i'); if (nb) nb.textContent = d.title; if (ni) ni.textContent = save.walkYT.artist; } } catch (e) {} } },
      error: c => { if (tok !== C.prevTok) return; C.err = c === 101 || c === 150 ? "That video's owner doesn't allow it to play outside YouTube. Try the artist's official upload." : c === 100 ? "That video isn't on YouTube any more." : "That video won't play here. Try another link."; stopPrev(); showErr(sec); } })
      .then(p => { if (tok !== C.prevTok) { try { p.destroy(); } catch (e) {} return; } C.loading = false; C.prev = p; })
      .catch(() => { if (tok !== C.prevTok) return; C.loading = false; host.innerHTML = ''; C.err = navigator.onLine === false ? "You're offline, so the preview can't load. Your pick is saved." : "YouTube didn't load just now. Your pick is saved; try Preview again."; showErr(sec); });
  }
  // the Player tab's walk-on row (v08) points here instead of listing the old stingers
  if (typeof showPlayer === 'function') { const _sp = showPlayer; showPlayer = function () { const r = _sp.apply(this, arguments); try { const sec = document.getElementById('walkSec'); if (sec) { creatorCSS(); const cur = current();
    sec.innerHTML = `<div class="c3x-sh"><b>Walk-on music</b><span>Club level and up</span></div><div class="s4w-now"><small>Your walk-on</small><b>${esc(cur.title)}</b><button type="button" class="s4w-btn pri" id="s4wChange">Change</button><i>${esc(cur.artist || '')}</i></div>`;
    sec.querySelector('#s4wChange').onclick = () => openWalk(); } } catch (e) { console.warn('s4 walk tab', e); } return r; }; }
  function openWalk() { try { showCreator(true); const b = document.querySelector('#cxSteps [data-s="walk"]'); b && b.click(); } catch (e) { console.warn('s4 openWalk', e); } }
  function installStep() {
    const steps = document.getElementById('cxSteps'), form = document.querySelector('#creator .cx-sec[data-s="game"]'); if (!steps || !form || document.querySelector('#creator .cx-sec[data-s="walk"]')) return;
    const b = document.createElement('button'); b.type = 'button'; b.dataset.s = 'walk'; b.setAttribute('aria-pressed', 'false'); b.textContent = 'Walk-on'; steps.appendChild(b);
    const sec = document.createElement('div'); sec.className = 'cx-sec'; sec.dataset.s = 'walk'; sec.hidden = true; form.parentNode.insertBefore(sec, form.nextSibling);
    b.addEventListener('click', () => { renderWalk(sec); ytApi().catch(() => {}); });
    steps.addEventListener('click', ev => { const t = ev.target.closest('button'); if (!t) return; document.getElementById('creator').classList.toggle('s4-walk', t.dataset.s === 'walk'); if (t.dataset.s !== 'walk') stopPrev(); });
  }
  installStep();
  if (typeof showCreator === 'function') { const _sc = showCreator; showCreator = function () { installStep(); const r = _sc.apply(this, arguments); try { const w = document.querySelector('#creator .cx-sec[data-s="walk"]'); document.getElementById('creator').classList.toggle('s4-walk', !!w && !w.hidden); } catch (e) {} return r; }; }
  const _bmx = typeof beginMatch === 'function' ? beginMatch : null; if (_bmx) { window.beginMatch = beginMatch = function () { stopPrev(); return _bmx.apply(this, arguments); }; }

  window.TOPS_MUSIC_API = { parseLink, toSecs, SONGS, MOODS, TRACKS, venue, playlist, state: () => ({ mode: MP.mode, track: MP.list[MP.i] || null, vol: +MP.vol.toFixed(2), src: MP.el && MP.el.src, walk: !!W.card, walkClass: W.card && W.card.className, yt: !!W.p, why: W.why || null, ms: W.t0 ? Math.round(performance.now() - W.t0) : null }), walkStart, walkStop, openWalk, enc: encWalk, _el: el };
})();
