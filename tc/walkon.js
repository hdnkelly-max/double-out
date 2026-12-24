// S4 walk-ons (Engine). Off unless the shared S4 test flag is on (?s4=1, kept in tops_s4; ?s4=0 off).
//  1. Creator: a Walk-on step. ~40 well-known darts walk-ons stored as their official YouTube video IDs (title, artist, mood),
//     browsable by mood, or any YouTube link pasted in (we take the video ID and ?t= from it). No API key, no search call.
//     Preview with youtube-nocookie and set where your walk-on starts. The venue house track and the lads' tracks stay on offer.
//  2. The walk-on (a Career match, Club and up; online, as each player steps up for the bull): an entrance moment. A framed big
//     screen over the board while your figure stands at the oche below it, never on top of the player: the video (200 px tall
//     at least, YouTube's rule) with your name and the song under it. It ends at your first throw, a tap on Skip or anywhere
//     else, or after 14 s.
//  3. If YouTube doesn't start the song itself within 3 s (an ad first, a phone that blocks it, offline, an error), the video
//     closes and the screen plays the song's style track instead (tools/music/walkons.py, ours), named as that track, never
//     as the song. Nothing here inspects, skips or mutes an ad: we just don't play the video.
// Needs tc/music.js (the venue tracks) for the house-track pick. Nothing here runs on a throw frame.
window.TOPS_S4FLAG = window.TOPS_LAUNCH ? TOPS_LAUNCH.s4 : (() => { try { const q = new URLSearchParams(location.search).get('s4'); if (q === '1' || q === '0') localStorage.setItem('tops_s4', q); return localStorage.getItem('tops_s4') === '1' || !!window.TOPS_S4BOOT; } catch (e) { return !!window.TOPS_S4BOOT; } })();
(function () {
  'use strict';
  if (!window.TOPS_S4FLAG) return;
  const LOG = (e, d) => { try { window.TOPS_LOG && TOPS_LOG.log(e, d || {}); } catch (x) {} };
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const MAPI = () => window.TOPS_MUSIC_API || null;
  const venue = () => { try { return MAPI().venue(); } catch (e) { return 'pub'; } };
  const venueName = () => { try { return MAPI().TRACKS[venue()].n; } catch (e) { return 'The house track'; } };
  // the style tracks (s3/music/walkon/<mood>.mp3): what plays when the real song can't
  const STYLE = { arena: 'Arena anthem', sing: 'Terrace singalong', rock: 'Rock riff', beats: 'Dance floor', good: 'Feel-good', kiwi: 'Island strum' };
  const surl = p => { const h = (window.TOPS_S3V || {})[p]; return p + (h ? '?v=' + h : ''); };
  const styleUrl = m => surl('s3/music/walkon/' + (STYLE[m] ? m : 'arena') + '.mp3');
  const venueUrl = () => { try { return MAPI().url(venue()); } catch (e) { return null; } };
  const venueHook = () => { try { return MAPI().TRACKS[venue()].hook || 0; } catch (e) { return 0; } };
  const MP = { el: null, armed: false };
  function el() { if (MP.el) return MP.el; const a = MP.el = new Audio(); a.preload = 'none'; a.volume = 0; return a; }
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

  // ---------- the walk-on: the entrance screen ----------
  const W = { tok: 0, p: null, el: null, t0: 0, max: 14000, fb: false, why: null, mode: null };
  const EQ = '<span class="eq" aria-hidden="true"><i></i><i></i><i></i><i></i></span>';
  /* Experience's TV-bug walk-on (wip/s4/walkon, ChatGPT 9.2): the score bug's sibling. Same panel, the same title bar with a slash tab,
     the same six level trims; the plate is the level's own venue art; the name row is a bug player row with Skip in the score cell; the foot
     says honestly what's playing; a hairline drains over the walk-on's time. Behaviour unchanged. */
  function entCSS() {
    if (document.getElementById('s4EntCss')) return; const st = document.createElement('style'); st.id = 's4EntCss'; st.textContent = `
    #s4Ent{--bg:#16171a;--ink:#f2f2f2;--mut:#8f929a;--line:rgba(255,255,255,.08);--acc:#f2f2f2;--accI:#111;--cell:rgba(255,255,255,.05);--accS:#f2f2f2;
      position:fixed;z-index:2147482000;left:50%;top:calc(52px + env(safe-area-inset-top,0px));width:min(calc(100vw - 24px),440px);transform:translate(-50%,-8px) scale(.985);opacity:0;
      transition:opacity .35s ease,transform .35s ease;color:var(--ink);font-family:Inter,system-ui,sans-serif}
    #s4Ent.on{opacity:1;transform:translate(-50%,0) scale(1)}#s4Ent.s4-out{opacity:0;transform:translate(-50%,-8px) scale(.985);transition-duration:.6s}
    #s4Ent .wob{position:relative;background:var(--bg);border-radius:10px;overflow:hidden;box-shadow:0 14px 40px rgba(0,0,0,.6),0 0 0 1px rgba(255,255,255,.04)}
    #s4Ent .hdr{display:flex;align-items:center;gap:8px;height:22px;padding-right:9px;border-bottom:1px solid var(--line)}
    #s4Ent .hdr .t{align-self:stretch;display:flex;align-items:center;padding:0 14px 0 10px;font:800 10px/1 Inter,system-ui,sans-serif;letter-spacing:.14em;text-transform:uppercase;color:var(--accI);background:var(--acc);clip-path:polygon(0 0,100% 0,calc(100% - 8px) 100%,0 100%);white-space:nowrap}
    #s4Ent .hdr .ev{flex:1;min-width:0;font:700 10px/1 Inter,system-ui,sans-serif;letter-spacing:.1em;text-transform:uppercase;color:var(--mut);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
    #s4Ent .hdr .ev b{color:var(--ink);font-weight:800}#s4Ent .hdr .ev .v{text-transform:none}
    #s4Ent .eq{display:inline-flex;align-items:flex-end;gap:2px;height:11px;flex:none}#s4Ent .eq i{display:block;width:3px;height:100%;background:var(--accS);border-radius:1px;transform:scaleY(.35);transform-origin:bottom}
    #s4Ent.live .eq i{animation:s4eq .9s ease-in-out infinite}#s4Ent.live .eq i:nth-child(2){animation-delay:-.3s}#s4Ent.live .eq i:nth-child(3){animation-delay:-.6s}#s4Ent.live .eq i:nth-child(4){animation-delay:-.15s}
    @keyframes s4eq{0%,100%{transform:scaleY(.3)}50%{transform:scaleY(1)}}
    #s4Ent .scr{position:relative;width:100%;aspect-ratio:16/9;min-height:200px;overflow:hidden;background:#000 center/cover no-repeat}#s4Ent .scr iframe{position:absolute;inset:0;width:100%;height:100%;border:0}
    #s4Ent .gfx{position:absolute;inset:0}
    #s4Ent .gfx::before{content:"";position:absolute;inset:0;background:linear-gradient(180deg,rgba(0,0,0,.15) 0%,rgba(0,0,0,0) 30%,rgba(0,0,0,.55) 62%,rgba(0,0,0,.92) 100%)}
    #s4Ent .gfx .chip{position:absolute;left:12px;top:10px;white-space:nowrap;font:800 9px/1 Inter,system-ui,sans-serif;letter-spacing:.14em;text-transform:uppercase;color:#fff!important;background:rgba(0,0,0,.62)!important;border:1px solid rgba(255,255,255,.24)!important;border-radius:4px!important;padding:5px 7px 4px!important;z-index:1;display:inline-block!important;width:auto!important;height:auto!important}
    #s4Ent .gfx b{z-index:1;position:absolute;left:12px;right:64px;bottom:12px;font:400 38px/.9 'Bebas Neue','Barlow Condensed',Impact,sans-serif;letter-spacing:.02em;text-transform:uppercase;text-shadow:0 2px 14px rgba(0,0,0,.6);color:#fff}
    #s4Ent .gfx .eq{z-index:1;position:absolute;right:14px;bottom:15px;height:30px;gap:4px}#s4Ent .gfx .eq i{width:6px;border-radius:1.5px}
    #s4Ent .row{display:grid;grid-template-columns:16px minmax(0,1fr) 96px;height:54px}
    #s4Ent .mk{display:flex;align-items:center;justify-content:center}#s4Ent .mk i{width:0;height:0;border-left:7px solid var(--accS);border-top:5px solid transparent;border-bottom:5px solid transparent}
    #s4Ent .nm{display:flex;flex-direction:column;justify-content:center;min-width:0;padding-right:8px}
    #s4Ent .nm b{font:400 32px/.95 'Bebas Neue','Barlow Condensed',Impact,sans-serif;letter-spacing:.05em;text-transform:uppercase;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
    #s4Ent .nm small{font:600 11px/1.2 Inter,system-ui,sans-serif;color:var(--mut);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
    #s4Ent .sk{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2px;border:0;border-left:1px solid var(--line);background:var(--cell);color:var(--ink);cursor:pointer;font:inherit;min-height:44px;padding:0}
    #s4Ent .sk b{font:400 22px/1 'Bebas Neue','Barlow Condensed',Impact,sans-serif;letter-spacing:.08em}#s4Ent .sk small{font:700 8px/1 Inter,system-ui,sans-serif;letter-spacing:.12em;text-transform:uppercase;color:var(--mut)}
    #s4Ent .ft{display:flex;align-items:center;gap:8px;min-height:30px;padding:6px 10px 7px;border-top:1px solid var(--line);font:600 11.5px/1.25 Inter,system-ui,sans-serif;color:var(--mut)}
    #s4Ent .ft .nt{flex:none;width:16px;height:16px;border-radius:50%;display:grid;place-items:center;font:800 10px/1 Inter,system-ui,sans-serif;color:var(--accI);background:var(--acc)}
    #s4Ent .ft.fb .nt{background:transparent;color:var(--mut);border:1px solid var(--mut)}
    #s4Ent .ft .tx{min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}#s4Ent .ft .tx b{font:400 16px/1 'Bebas Neue','Barlow Condensed',Impact,sans-serif;letter-spacing:.05em;color:var(--ink);margin-right:5px}
    #s4Ent .tm{position:absolute;left:0;bottom:0;height:2px;width:100%;background:var(--accS);opacity:.9;transition:width linear}
    #s4Ent.L2{--accS:#c99b52;--bg:#18140f;--mut:#9c8b74;--acc:#8a6238;--accI:#f6e9d6;--line:rgba(167,120,74,.2)}#s4Ent.L2 .wob{box-shadow:inset 0 1px 0 #6e5030,0 14px 40px rgba(0,0,0,.6)}
    #s4Ent.L3{--accS:#e1262d;--bg:#0e1524;--mut:#8f9bb3;--acc:#e1262d;--accI:#fff;--line:rgba(255,255,255,.09)}
    #s4Ent.L4{--accS:#d6dbe2;--bg:#0c0c0e;--mut:#9aa0a8;--acc:linear-gradient(180deg,#eef1f5,#aab1bb);--accI:#0c0c0e}#s4Ent.L4 .wob{box-shadow:inset 0 1px 0 #aab1bb,0 14px 40px rgba(0,0,0,.6)}
    #s4Ent.L5{--accS:#e8323d;--bg:linear-gradient(180deg,#0e1a3d,#060b1c);--mut:#a3b0cf;--line:rgba(196,204,218,.16);--acc:linear-gradient(180deg,#e8323d,#b5141f);--accI:#fff}
    #s4Ent.L6{--accS:#d4af37;--bg:linear-gradient(180deg,#15110a,#070604);--ink:#f4ecd6;--mut:#a8916a;--line:rgba(212,175,55,.22);--acc:linear-gradient(180deg,#f3d77a,#c99a2e 60%,#a67a1c);--accI:#1a1307;--cell:rgba(255,255,255,.035)}
    #s4Ent.L6 .wob{box-shadow:inset 0 1px 0 #d4af37,inset 0 -1px 0 #7a5f1c,0 14px 40px rgba(0,0,0,.6)}#s4Ent.L6 .mk i{filter:drop-shadow(0 0 4px #d4af37)}
    #s4Ent.L6 .hdr .ev{font:600 9.5px/1 Cinzel,Georgia,serif;letter-spacing:.06em;color:#e9cf7a}#s4Ent.L6 .hdr .ev b{color:#f3d77a}#s4Ent.L6 .row{box-shadow:inset 0 1px 0 rgba(212,175,55,.45)}#s4Ent.L6 .nm b{color:#f6e7b8}
    @media (prefers-reduced-motion:reduce){#s4Ent .eq i{animation:none!important;transform:scaleY(.7)}#s4Ent .tm{display:none}}
    /* the hidden-UI overlays (tc walk-out, S4 ceremony) leave it up: a playing embed must be seen */
    body.tc-walking #s4Ent#s4Ent#s4Ent#s4Ent,body.tc-oppwalk #s4Ent#s4Ent#s4Ent#s4Ent{visibility:visible!important}
    /* in the walk-out it sits lower under the banner, but never past 52 % of the screen (the player is below) */
    body.tc-walking #s4Ent,body.tc-oppwalk #s4Ent{top:min(calc(9vh + 44px),calc(52vh - var(--wobH,312px)))}
    /* desktop: over the board (left), the figure keeps the right-hand view */
    body.feel-desk #s4Ent{left:29vw;top:96px;width:min(44vw,560px)}
    @media (max-height:560px){#s4Ent{top:8px;width:min(60vw,400px)}#s4Ent .scr{min-height:0}}`; document.head.appendChild(st);
  }
  const TRIM = [1, 2, 3, 3, 4, 5, 6];   // career level 0..6 -> the score bug's trims
  const ROUND = { G: 'Group match', F: 'Final', SF: 'Semi-final', QF: 'Quarter-final', L16: 'Last 16', L32: 'Last 32', L64: 'Last 64', L128: 'Last 128' };
  const lvl = () => { try { return Math.max(0, Math.min(6, career().circuit.level | 0)); } catch (e) { return 1; } };
  const s3a = p => { const h = (window.TOPS_S3V || {})[p]; return p + (h ? '?v=' + h : ''); };
  const local = w => String(w || '').replace(/\bHenderson RSA\b/g, 'Tūī Downs RSA');   // Producer 30 Nov: the local club is the Tūī Downs RSA
  // the round, the opponent, the event and where it is (all real: S, the Circuit's event); anything missing is left out
  function where() { const o = { round: '', opp: '', ev: '', at: '' };
    try { if (typeof S !== 'undefined' && S && S.p && S.p[1]) o.opp = S.p[1].disp || S.p[1].name || ''; } catch (e) {}
    try { const C = window.TOPS_CIRCUIT; if (S && S.s3 && C) { const e = C.eventOf(S.s3.id); if (e) { o.ev = e.n.split(' · ')[0]; o.at = local(e.where || ''); } o.round = ROUND[S.s3.round] || ''; } } catch (e) {}
    return o; }
  function head(e, who) { const w = where(), ev = e.querySelector('.hdr .ev'), sm = e.querySelector('.nm small'); if (!ev) return;
    if (who) { ev.innerHTML = w.ev ? `<b>${esc(w.ev)}</b>` : ''; if (sm) sm.textContent = w.at || ''; return; }
    ev.innerHTML = (w.round ? `<b>${esc(w.round)}</b>` : w.ev ? `<b>${esc(w.ev)}</b>` : '') + (w.opp ? ` <span class="v">v</span> ${esc(w.opp)}` : '');
    if (sm) sm.textContent = [w.ev, w.at].filter(Boolean).join(' · ');
    const x = e.querySelector('.ft .tx'); if (W.mode === 'house' && x && w.at) x.innerHTML = `<b>House track</b>${esc(w.at)}`; }
  const myPick = () => save.walkon === 'yt' && save.walkYT && save.walkYT.id ? save.walkYT : null;
  const moodOf = pk => { const k = pk && SONGS.find(s => s.id === pk.id); return (k && k.mood) || (pk && pk.mood) || 'arena'; };
  // pick: {id, t, title, artist, mood} for a YouTube song; null for the venue house track. who: a mate's name online (null = you)
  function walkStart(pick, who, maxMs) {
    walkStop(0, 'replaced'); entCSS(); const tok = ++W.tok, mood = moodOf(pick); W.t0 = performance.now(); W.max = maxMs || 14000; W.fb = false; W.why = null;
    const name = who || save.name || 'You';
    const e = W.el = document.createElement('div'); e.id = 's4Ent'; e.setAttribute('role', 'region'); e.setAttribute('aria-label', 'Walk-on');
    const L = lvl(); e.className = 'L' + TRIM[L]; e.dataset.lv = L;
    const first = who ? String(who).split(' ')[0] : '';
    e.innerHTML = `<div class="wob"><div class="hdr"><span class="t">${esc(who ? first + "'s walk-on" : 'Walk-on')}</span><span class="ev"></span>${EQ}</div><div class="scr"></div>`
      + `<div class="row"><span class="mk"><i></i></span><div class="nm"><b>${esc(name)}</b><small></small></div><button type="button" class="sk" aria-label="Skip the walk-on"><b>Skip</b><small>or tap</small></button></div>`
      + `<div class="ft"><span class="nt">♪</span><span class="tx"></span></div><i class="tm"></i></div>`;
    document.body.appendChild(e); head(e, who); setTimeout(() => { if (tok === W.tok) head(e, who); }, 400);
    const fitH = () => { if (!e.isConnected) { removeEventListener('resize', fitH); return; } try { document.body.style.setProperty('--wobH', e.offsetHeight + 'px'); } catch (x) {} }; addEventListener('resize', fitH);   /* measured on build and on resize (Engine b2f5b41) */
    requestAnimationFrame(() => requestAnimationFrame(() => { e.classList.add('on'); fitH();
      const tm = e.querySelector('.tm'); if (tm) { tm.style.transitionDuration = W.max + 'ms'; tm.style.width = '0%'; } }));
    e.querySelector('.sk').onclick = ev => { ev.stopPropagation(); walkStop(500, 'skip'); };
    // the foot says what's playing: kind 'yt' (title, artist), 'style' (the stand-in, never the song), 'house' (the venue's own)
    const line = (t, kind, sub) => { const f = e.querySelector('.ft'), x = f && f.querySelector('.tx'); if (x) { f.classList.toggle('fb', kind === 'style'); f.querySelector('.nt').textContent = kind === 'style' ? '♪' : '♪';
        x.innerHTML = kind === 'yt' ? `<b>${esc(t)}</b>${esc(sub || '')}` : kind === 'style' ? '<b>Playing a TOPS track</b>Your song was unavailable' : `<b>House track</b>${esc(sub || '')}`; }
      const sp = document.querySelector('#tcWalk .tc-wk-ban span[data-s4]'); if (sp) sp.textContent = '♪ ' + t; };
    window.TOPS_MUSIC_HOLD = true;
    if (pick && pick.id && navigator.onLine !== false) {
      W.mode = 'yt'; line(pick.title, 'yt', pick.artist || '');
      let playing = false, guard = 0;
      // the song plays only if the player reports PLAYING (its documented state) within 3 s; otherwise the video closes and the
      // style track plays, named as itself
      const fail = why => { if (tok !== W.tok || playing) return; clearTimeout(guard); LOG('s4_walk_fallback', { why: String(why).slice(0, 40) });
        try { W.p && W.p.destroy(); } catch (x) {} W.p = null; style(e, mood, line); };
      guard = setTimeout(() => fail('no play in 3 s'), 3000);
      makePlayer(e.querySelector('.scr'), pick.id, pick.t || 0, {
        state: s => { if (tok === W.tok) e.classList.toggle('live', s === 1); if (s === 1 && tok === W.tok && !playing) { playing = true; clearTimeout(guard); LOG('s4_walk_yt', { id: pick.id, ms: Math.round(performance.now() - W.t0) }); } },
        error: c => fail('yt error ' + c) })
        .then(p => { if (tok !== W.tok) { try { p.destroy(); } catch (x) {} return; } W.p = p; })
        .catch(x => fail(x.message));
    } else if (pick && pick.id) style(e, mood, line);
    else house(e, line);
  }
  // the plate: the level's own venue art, a chip saying what kind of track it is, the track's name once
  function gfx(e, big, small) { const s = e.querySelector('.scr'); s.style.backgroundImage = `url(${s3a('s3/img/v' + (+e.dataset.lv || 0) + '.jpg')})`; s.innerHTML = `<div class="gfx"><span class="chip">${esc(small)}</span><b>${esc(big)}</b>${EQ}</div>`; }
  // the honest stand-in: the song's style track, under its own name
  function style(e, mood, line) { W.fb = true; W.mode = 'style'; gfx(e, STYLE[mood], 'TOPS walk-on track'); line(STYLE[mood], 'style'); play(styleUrl(mood), 0); }
  function house(e, line) { W.mode = 'house'; gfx(e, venueName(), 'Venue house track'); const w = where(); line(venueName(), 'house', w.at || ''); const u = venueUrl(); if (u) play(u, venueHook()); }
  function play(u, at) {
    const a = el(), tok = W.tok, e = W.el; a.volume = 0; MP.want = .8;
    a.onplaying = () => { if (e && tok === W.tok) e.classList.add('live'); }; a.onpause = () => { if (e) e.classList.remove('live'); };
    // a track still loading when the walk-on is dismissed never starts
    const go = () => { if (tok !== W.tok) return; try { a.currentTime = at; } catch (x) {} a.play().catch(() => { LOG('s4_walk_silent', {}); }); };
    if (a.src && a.src.endsWith(u) && a.readyState >= 1) go(); else { a.addEventListener('loadedmetadata', go, { once: true }); a.src = u; a.load(); }
  }
  setInterval(() => { try { const a = MP.el; if (!a) return; const tgt = AU.on ? (MP.want || 0) : 0; a.volume = Math.max(0, Math.min(1, a.volume + Math.sign(tgt - a.volume) * Math.min(.06, Math.abs(tgt - a.volume)))); if (!tgt && a.volume <= 0 && !a.paused) a.pause(); } catch (e) {} }, 80);
  function walkStop(ms, why) {
    const e = W.el, p = W.p; if (!e && !p) return; W.tok++; W.el = null; W.p = null; W.why = why || 'stop'; MP.want = 0; const f = ms == null ? 1500 : ms;
    if (e) { e.classList.add('s4-out');   /* not 'out': the game hides body.lk-match .out at once */ setTimeout(() => e.remove(), Math.max(400, f)); }
    if (p) { let k = 0; const n = Math.max(1, f / 100 | 0); const iv = setInterval(() => { k++; try { p.setVolume(Math.max(0, 85 * (1 - k / n))); } catch (x) {} if (k >= n) { clearInterval(iv); try { p.destroy(); } catch (x) {} } }, 100); }
    setTimeout(() => { if (!W.el) window.TOPS_MUSIC_HOLD = false; }, f + 200);
  }
  // ends: your first throw, a tap anywhere off the screen, the match ending, 14 s
  setInterval(() => { try { if (!W.el) return; const t = performance.now() - W.t0, pull = typeof S !== 'undefined' && S && S.pulling && S.cur === 0; if (pull || (typeof S !== 'undefined' && S && S.done) || t > W.max) walkStop(pull ? 1000 : 1500, pull ? 'pull' : t > W.max ? 'max' : 'done'); } catch (e) {} }, 200);
  addEventListener('pointerdown', ev => { try { if (W.el && !W.el.contains(ev.target) && performance.now() - W.t0 > 600) walkStop(1000, 'tap'); } catch (e) {} }, { capture: true, passive: true });
  // a tap starts the walk-on's audio element once inside the tap (iOS then lets it play at the walk-on without one)
  addEventListener('pointerdown', () => { if (MP.armed) return; MP.armed = true; try { const a = el(); if (!a.src) { a.src = styleUrl(moodOf(myPick())); a.volume = 0; a.play().then(() => a.pause()).catch(() => {}); } } catch (e) {} }, { passive: true });
  // when: the intro card of a Career match, Club and up (where v08 starts walk-on music). Lee's tracks still go through v08.
  if (typeof introCard === 'function') {
    const _ic = introCard; introCard = function (p0, p1, opts) {
      const r = _ic.apply(this, arguments);
      try { if ((save.walkon === 'yt' || save.walkon === 'venue') && opts && opts.mode === 'career' && !opts.practice && (opts.tier | 0) >= 1 && AU.on && !window.TOPS_ENTRANCE) walkStart(myPick(), null); } catch (e) { console.warn('s4 walk', e); }
      return r;
    };
  }
  if (typeof showHub === 'function') { const _sh = showHub; showHub = function () { try { stopPrev(); } catch (e) {} walkStop(300, 'hub'); const r = _sh.apply(this, arguments); try { if (myPick()) setTimeout(() => ytApi().catch(() => {}), 1500); } catch (e) {} return r; }; }
  // the tc walk-out banner names what's playing (and follows it to the style track)
  new MutationObserver(() => { try { const ban = document.querySelector('#tcWalk .tc-wk-ban'); if (!ban || ban.dataset.s4) return; ban.dataset.s4 = '1'; const pk = myPick(); const t = W.mode === 'style' ? STYLE[moodOf(pk)] : pk ? pk.title : save.walkon === 'venue' ? venueName() : null; if (!t) return; let sp = ban.querySelector('span'); if (!sp) { sp = document.createElement('span'); ban.appendChild(sp); } sp.dataset.s4 = '1'; sp.textContent = '♪ ' + t; } catch (e) {} }).observe(document.body, { childList: true });
  // online: your song goes out with your seat ('yt:<id>:<start>:<mood>'; a game without the flag finds no such track and stays
  // quiet), and a mate's song plays on your screen as they step up for the bull
  const encWalk = () => { const pk = myPick(); return pk ? 'yt:' + pk.id + ':' + (pk.t | 0) + ':' + moodOf(pk) : null; };
  if (typeof mpMeta === 'function') { const _mm = mpMeta; mpMeta = function () { const m = _mm.apply(this, arguments); try { const e = encWalk(); if (m && e) m.walk = e; } catch (x) {} return m; }; }
  // the host's own seat in the match start reads save.walkon directly (game4 / v10), so put the song in there too
  if (typeof netSend === 'function') { const _ns = netSend; netSend = function (t, m) { try { if (t === 'start' && m && Array.isArray(m.players) && typeof NET !== 'undefined') { const me = m.players.find(p => p.key === NET.myId), e = encWalk(); if (me && e && me.walk === 'yt') me.walk = e; } } catch (x) {} return _ns.apply(this, arguments); }; }
  if (window.TOPS_walk) {
    const _pw = TOPS_walk.playWalk, _sw = TOPS_walk.stopWalk;
    TOPS_walk.playWalk = function (id) {
      const m = /^yt:([\w-]{11}):(\d+)(?::(\w+))?$/.exec(String(id || ''));
      if (!m && id !== 'venue' && id !== 'yt') return _pw.apply(this, arguments);
      const online = typeof S !== 'undefined' && S && S.online; if (!online || window.TOPS_ENTRANCE) return;   // your Career walk-on starts from introCard
      try { _sw(); } catch (e) {}
      try { const who = S.cur !== 0 && S.p && S.p[S.cur] ? (S.p[S.cur].disp || S.p[S.cur].name) : null; const known = m && SONGS.find(s => s.id === m[1]); const mine = !who && myPick();
        const pk = m ? { id: m[1], t: +m[2], mood: m[3] || (known && known.mood) || 'arena', title: known ? known.title : (mine ? mine.title : 'Their song'), artist: known ? known.artist : (mine ? mine.artist : '') } : (id === 'yt' ? mine : null);
        if (AU.on) walkStart(pk, who, 7000); } catch (e) { console.warn('s4 walk mp', e); }
    };
    TOPS_walk.stopWalk = function () { try { walkStop(800, 'stopWalk'); } catch (e) {} return _sw.apply(this, arguments); };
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
  function current() { if (save.walkon === 'yt' && save.walkYT) return { kind: 'yt', ...save.walkYT }; const l = LADS.find(x => x[0] === save.walkon); if (l) return { kind: 'lads', id: l[0], title: l[1], artist: l[2] }; return { kind: 'venue', title: venueName(), artist: 'Venue house track' }; }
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
    let rows = row('data-house="1"', cur.kind === 'venue', 'Venue house track', venueName() + ', changes as you move up', 'pin')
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
    C.prevTok++; C.loading = false; C.song = false; try { C.prev && C.prev.destroy(); } catch (e) {} C.prev = null; window.TOPS_MUSIC_HOLD = false;
    if (C.lads) { C.lads = false; try { TOPS_walk.stopWalk(); } catch (e) {} }
    if (!keepDom) { const pv = document.getElementById('s4wPv'); if (pv) pv.innerHTML = ''; const s2 = document.querySelector('.s4w [data-act=setstart]'); if (s2) s2.disabled = true; }
  }
  const showErr = sec => { const e = sec.querySelector('#s4wErr'); if (e) e.textContent = C.err; const pb = sec.querySelector('[data-act=preview]'); if (pb) pb.textContent = 'Preview'; };
  function preview(id, t, sec) {
    stopPrev(); const tok = ++C.prevTok, host = sec.querySelector('#s4wPv'); if (!host) return; C.loading = true; window.TOPS_MUSIC_HOLD = true;
    host.innerHTML = '<div style="height:100%;display:grid;place-items:center;color:#b9c3c1;font:600 13px Manrope,sans-serif">Loading…</div>';
    const b = sec.querySelector('[data-act=preview]'); if (b) b.textContent = 'Stop';
    makePlayer(host, id, t, {
      state: (s, p) => { if (tok !== C.prevTok) return; C.song = s === 1 || (s === 2 && C.song); const s2 = sec.querySelector('[data-act=setstart]'); if (s2) s2.disabled = !C.song; if (s !== 1) return;
        // a pasted link: name it from the video itself once it plays
        if (save.walkYT && save.walkYT.custom && save.walkYT.id === id) { try { const d = p.getVideoData(); if (d && d.title) { save.walkYT.title = d.title; save.walkYT.artist = d.author || 'From YouTube'; persist(); const nb = sec.querySelector('.s4w-now b'), ni = sec.querySelector('.s4w-now i'); if (nb) nb.textContent = d.title; if (ni) ni.textContent = save.walkYT.artist; } } catch (e) {} } },
      error: c => { if (tok !== C.prevTok) return; C.err = c === 101 || c === 150 ? "That video's owner doesn't allow it to play outside YouTube. Try the artist's official upload." : c === 100 ? "That video isn't on YouTube any more." : "That video won't play here. Try another link."; stopPrev(); showErr(sec); } })
      .then(p => { if (tok !== C.prevTok) { try { p.destroy(); } catch (e) {} return; } C.loading = false; C.prev = p; })
      .catch(() => { if (tok !== C.prevTok) return; C.loading = false; window.TOPS_MUSIC_HOLD = false; host.innerHTML = ''; C.err = navigator.onLine === false ? "You're offline, so the preview can't load. Your pick is saved." : "YouTube didn't load just now. Your pick is saved; try Preview again."; showErr(sec); });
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

  window.TOPS_WALKON_API = { parseLink, toSecs, SONGS, MOODS, STYLE, moodOf, openWalk, walkStart, walkStop, enc: encWalk, _el: el,
    state: () => ({ on: !!W.el, mode: W.mode, fb: W.fb, why: W.why, ms: W.t0 ? Math.round(performance.now() - W.t0) : null, yt: !!W.p, src: MP.el && MP.el.src, paused: !MP.el || MP.el.paused, vol: MP.el ? +MP.el.volume.toFixed(2) : 0, t: MP.el ? +MP.el.currentTime.toFixed(1) : 0 }) };
})();
