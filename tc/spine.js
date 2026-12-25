/* TOPS SEASON 5 · THE CAREER SPINE (Career). One place that knows what the career is for, where you are in it, what comes next and what it was like when it ends.
   Everything is READ from the Circuit's own state (career().circuit = k: history, titles, mlog, road, champ, rival). Pure functions, Node-testable, no DOM, no clock, no randomness.
   Nothing here touches a draw, an average or a throw. Other people draw it; this file never does.

     goal(k)       { dream, step, done, of, pct, line, champ }       the long goal, always answerable. dream = 'Win the World Championship' until you have, then the next thing to chase
     road(k)       [{ i, id, n, state, wk, stake, rules, room }]     the seven rooms, when you got to each, and what makes each one different
     unlocks(k)    [{ id, n, line, lvl, on, how }], has(k, id)       what each rung of the career opens. opened(k, id) = earned AND, for the walk-on studio and flight studio, the room is built
     list(k, c)    [{ id, n, d, have, need, done, wk, grp }]         THE LIST: 26 career goals; check(k, c) stamps new ones in k.list and returns them
     champ(k)      the champion's year: the title, the run, who you are chasing, every major, and when they come for it
     year(k, y)    the season wrap: a Circuit year (52 weeks) in numbers, with its awards and a verdict
     recap(k, c)   the story when you win the Worlds: the first night, the road, the rival, the worst night, the people you beat, the numbers. All of it happened
     rivalry(k)    the rival as a story with a stage (met, needle, grudge, settled) and what is at stake next time
     tie(k)        the Trans-Tasman as New Zealand v Australia: the running score of the eight ties
     trot(k)       a losing run and what to say about it; gifts(k, bank) / give(k, id, bank) = the money sink: things you do for the place you came from
     summary(k, c) the season in one plain object, for the archive and the Hall of Fame
     due(k)        [{ kind: 'recap'|'year'|'worlds', ... }] the screens owed to the player, oldest first; saw(k, item) marks one shown
   Save fields, all on k: road [{to, wk, why}] and peak (written by circuit.js promote), list {id: wk}, gifts {id: {n, wk}}, saw {key: 1}. */
(function (root) {
  'use strict';
  const C = () => root.TOPS_CIRCUIT || (typeof require === 'function' ? require('./circuit.js') : null);
  const F = { W: 9, F: 8, SF: 7, QF: 6, L16: 5, L32: 4, L64: 3, L128: 2, G: 1 }, r1 = x => x == null || !isFinite(x) ? null : Math.round(x * 10) / 10;
  const hash = s => { let h = 2166136261; for (const ch of String(s)) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619) >>> 0; } return h; }, pick = (a, s) => a[hash(s) % a.length];
  const H = k => (k && k.history) || [], M = k => (k && k.mlog) || [], yr = w => Math.floor((Math.max(1, w) - 1) / 52), wkOf = w => (w - 1) % 52 + 1, wins = (k, id) => H(k).filter(h => h.id === id && h.fin === 'W').length;
  const plural = (n, a, b) => n + ' ' + (n === 1 ? a : b || a + 's'), town = h => { const e = C().eventOf(h.id) || {}; return String(e.where || '').split(' · ').pop(); }, peak = k => Math.max(k.peak | 0, k.level | 0, H(k).reduce((m, h) => Math.max(m, h.level | 0), 0));

  /* ---------- the rooms ---------- */
  const ROOMS = [
    { room: 'The Kauri Arms', rules: 'Best of 3. Pairs every second Thursday, so somebody else can lose it for you.', stake: 'Beer money and your name on a cup', win: 'Win the Kauri Cup and you are gone the next morning.' },
    { room: 'The RSA', rules: 'Best of 3, straight knockout, sign in at the door.', stake: 'Your name on the honours board', win: 'The Waitākere Open is a straight ticket out.' },
    { room: 'A hall in a different town every week', rules: 'A group of four first, then best of 5 knockout. One loss does not kill you.', stake: 'Petrol money and a DPNZ place', win: 'Win the Auckland Open and skip the queue.' },
    { room: 'The first real stage', rules: 'Best of 5. An Order of Merit, eight events, and a table that remembers.', stake: 'Top ten go to Brisbane', win: 'Fly south for a softer draw. Stay in Auckland for the money.' },
    { room: 'Brisbane, one weekend', rules: 'Best of 7. Eight Kiwis, eight Aussies. You only play Australians until the semi-finals.', stake: 'One win is a Tour Card', win: 'Win the lot and go straight to the Palace.' },
    { room: 'Thirty-two boards and no crowd', rules: 'Best of 7. Nobody claps. Prize money is the only ranking.', stake: 'The top 32 go to the Palace', win: 'Win one event and you are in.' },
    { room: 'Alexandra Palace', rules: 'Sets. Three sets to win, three legs to a set. Seeds come in at the last 32, and one loss ends it.', stake: 'The World Championship', win: 'Win any event here first and you are a top seed: you start in the last 16.' }];
  function road(k) { const E = C(), R = (k.road || []); return E.LEVELS.map((L, i) => { const got = i === 0 ? { wk: 1 } : R.find(x => x.to === i); return Object.assign({ i, id: L.id, n: L.n, state: i === (k.level | 0) ? 'here' : got || i < (k.level | 0) ? 'done' : 'ahead', wk: got ? got.wk : null, why: got && got.why || null }, ROOMS[i]); }); }

  /* ---------- what the career opens ----------  how: said on the lock, before you have it */
  const UNLOCK = [
    { id: 'darts', lvl: 0, n: 'Your own darts', line: 'Pick a barrel. It will not help.', how: 'Turn up' },
    { id: 'walkon', lvl: 1, n: 'Walk-on studio', line: 'A song, an entrance and a name they will shout.', how: 'Get out of the pub', alt: k => H(k).some(h => h.fin === 'W'), or: 'or win any event' },
    { id: 'flights', lvl: 2, n: 'Flight studio', line: 'Draw your own flights. Yes, that is allowed. No, not that.', how: 'Reach the Regional Opens' },
    { id: 'tv', lvl: 3, n: 'Television', line: 'Cameras, captions, and a commentator who remembers everything you did wrong.', how: 'Reach the DPNZ Tour' },
    { id: 'fern', lvl: 4, n: 'The black shirt', line: 'The silver fern, for Brisbane and ever after.', how: 'Qualify for the Trans-Tasman' },
    { id: 'floor', lvl: 5, n: 'Sponsor boards', line: 'Your name on the board behind you. Spelt right, mostly.', how: 'Win a Tour Card' },
    { id: 'pyro', lvl: 6, n: 'The full entrance', line: 'Pyro, beams and ten thousand people singing about something else.', how: 'Reach the Palace' },
    { id: 'gold', lvl: 7, n: 'The champion’s entrance', line: 'Last out, gold everything. They stand up now.', how: 'Win the World Championship', alt: k => C().champs(k) > 0 }];
  const has = (k, id) => { const u = UNLOCK.find(x => x.id === id); return !!(u && k && (u.lvl <= peak(k) || (u.alt && u.alt(k)))); };
  // the walk-on stage and the workshop are rooms: earned by the career, opened when you build them (tc/club.js). Everything else opens by itself
  const ROOM = { walkon: ['stage', 1], flights: ['workshop', 2] }, roomFor = id => ROOM[id] ? { room: ROOM[id][0], level: ROOM[id][1] } : null;
  const opened = (k, id) => has(k, id) && (!ROOM[id] || !!(k.club && k.club.lv && (k.club.lv[ROOM[id][0]] | 0) >= ROOM[id][1]));
  const unlocks = k => UNLOCK.map(u => ({ id: u.id, n: u.n, line: u.line, lvl: u.lvl, on: has(k, u.id), open: opened(k, u.id), room: roomFor(u.id), how: u.how + (u.or ? ' ' + u.or : '') }));
  const nextUnlock = k => unlocks(k).find(u => !u.on) || null;

  /* ---------- the long goal ---------- */
  const CHASE = [[2, 'Gary Anderson'], [3, 'Michael van Gerwen'], [5, 'Raymond van Barneveld'], [16, 'Phil Taylor']];   // world titles, as history has them
  const MAJORS = [['worlds', 'World Championship'], ['matchplay', 'World Matchplay'], ['grand_slam', 'Grand Slam'], ['pl_playoffs', 'Premier League'], ['wc_pairs', 'World Cup']];
  const worldsIn = k => { const w = wkOf(k.week); return H(k).some(h => h.id === 'worlds' && h.week === k.week) ? 52 : 52 - w; };
  function goal(k) {
    const E = C(), n = E.champs(k), L = E.LEVELS[k.level | 0], at = k.level | 0;
    if (!n) { const step = at < 6 ? E.LEVELS[at + 1].n : null, left = 6 - at, wk = worldsIn(k);
      return { dream: 'Win the World Championship', step, done: at, of: 7, pct: Math.round(at / 7 * 100), champ: false, line: at === 6 && k.live && k.live.id === 'worlds' && k.live.rounds ? (n => n <= 1 ? 'One match from the title' : `${n} wins from the title`)(k.live.rounds.length - k.live.round) : at === 6 ? (E.topSeed(k) ? 'Top seed: you start in the last 16' : 'Win an event first: start in the last 16') : left === 1 ? 'One rung below the Palace' : `${left} rungs below the Palace`, now: L.up }; }
    const h = E.champOf(k), maj = MAJORS.filter(m => wins(k, m[0])).length, next = CHASE.find(c => c[0] > n), wk = worldsIn(k), rg = E.reigning(k);
    const dream = rg && h.run === 1 && n === 1 ? 'Defend the World Championship' : maj < 5 ? 'Win every major there is' : next ? `Catch ${next[1]} on ${next[0]} world titles` : 'There is nobody left to catch';
    return { dream, step: null, done: maj, of: 5, pct: maj * 20, champ: true, line: rg ? (wk ? `World Champion. ${plural(wk, 'week')} until you defend it` : 'World Champion. You defend it this week') : `${plural(n, 'world title')}. Somebody else has the trophy`, now: L.up };
  }
  function champ(k) { const E = C(), n = E.champs(k); if (!n) return null; const h = E.champOf(k), next = CHASE.find(c => c[0] > n), level = CHASE.filter(c => c[0] === n).map(c => c[1]);
    return { n, run: h.run, reigning: E.reigning(k), worldsIn: worldsIn(k), majors: MAJORS.map(m => ({ id: m[0], n: m[1], won: wins(k, m[0]) })), chase: next ? { n: next[0], who: next[1], away: next[0] - n } : null, level, harder: E.champField(k, E.eventOf('worlds')) > 0, invite: wins(k, 'champ_inv') };
  }

  /* ---------- THE LIST ---------- */
  const maxRun = k => { let b = 0, c = 0; M(k).forEach(l => { c = l.won ? c + 1 : 0; if (c > b) b = c; }); return b; };
  const evLines = k => { const g = {}; M(k).forEach(l => { (g[l.wk + ':' + l.ev] = g[l.wk + ':' + l.ev] || []).push(l); }); return Object.keys(g).map(x => g[x]); };
  const distinct = (k, re, fin) => new Set(H(k).filter(h => re.test(h.id) && (!fin || h.fin === fin)).map(h => h.id)).size;
  const OPENS = /^(northland|waikato|bop|manawatu|hb|akl_open)$/;
  const seenOff = k => ((k.rival && k.rival.hist) || []).length;
  const upset = k => M(k).reduce((m, l) => l.won && l.ma != null && l.oa != null ? Math.max(m, Math.round(l.oa - l.ma)) : m, 0);
  const cleanEv = k => evLines(k).some(e => e.some(l => l.fin === 'W') && e.length > 1 && e.every(l => l.won && (l.sets ? l.sets[1] : l.lg[1]) === 0));
  const b2b = k => { const h = H(k); let b = 0, c = 0; h.forEach(x => { c = x.fin === 'W' ? c + 1 : 0; b = Math.max(b, c); }); return b; };
  const firstOut = k => H(k).filter(h => { const e = C().eventOf(h.id); return e && h.fin === (e.kind === 'groupko' ? 'G' : C().roundsFor(e.size)[0]); }).length;
  const LIST = [
    { id: 'night', grp: 'Climb', n: 'Thursday’s sorted', d: 'Win a league night at the Kauri Arms', v: k => wins(k, 'pub_night') },
    { id: 'cup', grp: 'Climb', n: 'Name on the cup', d: 'Win the Kauri Cup', v: k => wins(k, 'kauri_cup') },
    { id: 'rsa', grp: 'Climb', n: 'Honours board', d: 'Win any night at the RSA', v: k => wins(k, 'club_night') + wins(k, 'interclub') + wins(k, 'assoc_open') },
    { id: 'road4', grp: 'Climb', n: 'Road trip', d: 'Play four different Opens', need: 4, v: k => distinct(k, OPENS) },
    { id: 'open1', grp: 'Climb', n: 'Big fish, small town', d: 'Win a Regional Open', v: k => distinct(k, OPENS, 'W') },
    { id: 'strait', grp: 'Climb', n: 'Cook Strait', d: 'Play a DPNZ weekend in the South Island', v: k => distinct(k, /^dpnz_(chc|dun)$/) },
    { id: 'dpnz', grp: 'Climb', n: 'On the telly', d: 'Win a DPNZ Tour event', v: k => distinct(k, /^dpnz_/, 'W') },
    { id: 'aussie', grp: 'Climb', n: 'Underarm this', d: 'Beat an Australian in Brisbane', v: k => M(k).filter(l => l.ev === 'tt_bne' && l.won).length },
    { id: 'card', grp: 'Climb', n: 'Carded', d: 'Win a Tour Card', v: k => k.card ? 1 : 0 },
    { id: 'floor', grp: 'Climb', n: 'Nobody clapped', d: 'Win a Pro Tour event', v: k => distinct(k, /^(pc_|pt_)/, 'W') },
    { id: 'palace', grp: 'Climb', n: 'The walk', d: 'Throw at the World Championship', v: k => H(k).filter(h => h.id === 'worlds').length },
    { id: 'worlds', grp: 'Climb', n: 'Champion of the World', d: 'Win the World Championship', gold: 1, v: k => C().champs(k) },
    { id: 'run10', grp: 'Nights', n: 'Ten on the trot', d: 'Win ten matches in a row', need: 10, v: maxRun },
    { id: 'clean', grp: 'Nights', n: 'Not a leg dropped', d: 'Win an event without losing a leg', v: k => cleanEv(k) ? 1 : 0 },
    { id: 'upset', grp: 'Nights', n: 'Daylight robbery', d: 'Beat someone who averaged ten more than you', need: 10, v: upset },
    { id: 'b2b', grp: 'Nights', n: 'Back to back', d: 'Win two events in a row', need: 2, v: b2b },
    { id: 'nothing', grp: 'Nights', n: 'From nothing', d: 'Win an event on a recovery entry', v: k => H(k).filter(h => h.rec && h.fin === 'W').length },
    { id: 'spoon', grp: 'Nights', n: 'Wooden spoon', d: 'Go out in your first match ten times. It counts', need: 10, v: firstOut },
    { id: 'rival', grp: 'Nights', n: 'Settled', d: 'See off a rival: beat them three times running', v: seenOff },
    { id: 'allnz', grp: 'Big nights', n: 'Every town', d: 'Win in all six DPNZ towns', need: 6, v: k => distinct(k, /^dpnz_/, 'W') },
    { id: 'pl', grp: 'Big nights', n: 'Thursday night, the other one', d: 'Win the Premier League', v: k => wins(k, 'pl_playoffs') },
    { id: 'black', grp: 'Big nights', n: 'Two Kiwis and a trophy', d: 'Win the World Cup for New Zealand', v: k => wins(k, 'wc_pairs') },
    { id: 'full', grp: 'Big nights', n: 'The full set', d: 'Win all five majors', need: 5, gold: 1, v: k => MAJORS.filter(m => wins(k, m[0])).length },
    { id: 'defend', grp: 'Big nights', n: 'Kept it', d: 'Defend the World Championship', need: 2, gold: 1, v: k => { let b = 0; const e = H(k).filter(h => h.id === 'worlds'); let c = 0; e.forEach(h => { c = h.fin === 'W' ? c + 1 : 0; b = Math.max(b, c); }); return b; } },
    { id: 'invite', grp: 'Big nights', n: 'Members only', d: 'Win the Champions Invitational', v: k => wins(k, 'champ_inv') },
    { id: 'power', grp: 'Big nights', n: 'The Power', d: 'Sixteen world titles. See you in a while', need: 16, gold: 1, v: k => C().champs(k) }];
  const list = k => LIST.map(g => { const need = g.need || 1, at = k.list && k.list[g.id], v = Math.max(0, +g.v(k) || 0); return { id: g.id, grp: g.grp, n: g.n, d: g.d, gold: !!g.gold, need, have: at != null ? need : Math.min(need, v), done: at != null || v >= need, wk: at != null ? at : null }; });
  function check(k) { const got = []; if (!k) return got; list(k).forEach(g => { if (g.done && g.wk == null) { (k.list = k.list || {})[g.id] = Math.max(1, (k.week | 0) - 1); got.push(g); } }); return got; }
  // the nearest unfinished ones: closest to done first, never the two jokes
  const nextList = (k, n) => list(k).filter(g => !g.done && g.id !== 'power' && g.id !== 'spoon').map((g, i) => ({ g, s: g.have / g.need - i / 100 })).sort((a, b) => b.s - a.s).slice(0, n || 3).map(x => x.g);

  /* ---------- the rival as a story ---------- */
  function rivalry(k) { const R = k.rival && k.rival.cur, hist = (k.rival && k.rival.hist) || []; if (!R && !hist.length) return null;
    if (!R) { const h = hist[hist.length - 1]; return { id: h.id, stage: 'settled', w: h.w, l: h.l, line: `You saw off ${h.id}, ${h.w} to ${h.l}. If you ever get to a Worlds final, guess who.`, next: null }; }
    const stage = R.run === 2 ? 'grudge' : R.n >= 3 ? 'needle' : 'met', nm = R.id.split(' ')[0];
    const line = R.run === 2 ? `One more win over ${R.id} and this is finished.` : R.w > R.l ? `You lead ${R.id} ${R.w} to ${R.l}. It is not over until you beat them three times running.` : R.w === R.l ? `${R.w} each with ${R.id}.` : `${R.id} leads ${R.l} to ${R.w}. Everybody at the Kauri knows it.`;
    return { id: R.id, stage, w: R.w, l: R.l, run: R.run, up: R.up, line, next: R.run === 2 ? `Beat ${nm} and settle it` : null }; }
  // the name on the other side of a Worlds final: the rival you have now, or the last one you saw off. The average of the round is the Circuit's, as always
  const finalist = k => { const v = k && k.rival; if (!v) return null; const R = v.cur && v.cur.n >= 2 ? v.cur : (v.hist || []).slice(-1)[0] || v.cur; return R ? R.id : null; };

  /* ---------- New Zealand v Australia ---------- */
  const AUS = ['Raymond Smith', 'Simon Whitlock', 'Damon Heta', 'Kyle Anderson', 'Corey Cadby', 'Gordon Mathers', 'Tim Pusey', 'Joe Comito', 'Brody Klinge'];
  function tie(k) { const lv = k.live && k.live.id === 'tt_bne' ? k.live : null, last = H(k).filter(h => h.id === 'tt_bne').slice(-1)[0], wk = lv ? k.week : last ? last.week : null; if (wk == null) return null; const me = lv ? (lv.round > 0 ? 1 : null) : last.fin === 'L16' ? 0 : 1;
    let nz = 0, au = 0; for (let i = 0; i < 7; i++) (hash('tie|' + wk + '|' + i) % 100 < 44 ? nz++ : au++); if (me === 1) nz++; if (me === 0) au++;
    return { nz, aus: au, played: nz + au, final: nz + au === 8, line: nz + au < 8 ? `New Zealand ${nz}, Australia ${au}, and you still to throw` : nz === au ? 'Four each. Nobody is happy' : nz > au ? `New Zealand ${nz}, Australia ${au}. Say that again slowly` : `Australia ${au}, New Zealand ${nz}. We don’t talk about it` }; }

  /* ---------- a bad run ---------- */
  function trot(k) { const L = M(k); let n = 0; for (let i = L.length - 1; i >= 0 && !L[i].won; i--) n++; if (n < 3) return null;
    const lines = n >= 8 ? ['Even the dartboard feels sorry for you.', 'You are keeping this league alive, one entry fee at a time.'] : n >= 5 ? ['It’s a rough trot. Everybody has one. Not usually this long.', 'Shazza has stopped asking how you got on.'] : ['Three on the spin. The board has not moved, for what it’s worth.', 'A bad patch. Throw a few with nobody watching.'];
    const last = L.slice(-n), close = last.filter(l => Math.abs(l.lg[0] - l.lg[1]) === 1).length, ma = last.map(l => l.ma).filter(x => x != null), oa = last.map(l => l.oa).filter(x => x != null), av = a => a.length ? a.reduce((s, x) => s + x, 0) / a.length : null, gap = av(ma) != null && av(oa) != null ? r1(av(oa) - av(ma)) : null;
    return { n, line: pick(lines, 'trot' + n + L.length), tip: close >= Math.ceil(n / 2) ? `${close} of those went to the last leg. It is your doubles, not your scoring.` : gap != null && gap > 5 ? `You are ${gap} a visit behind them. The practice board is free.` : 'You are throwing level with them. It turns.', close, gap }; }

  /* ---------- what money is for: things you do for the place you came from. Nothing here throws a dart ---------- */
  const GIFTS = [
    { id: 'shout', n: 'Shout the bar', price: 200, many: true, d: 'Everyone at the Kauri. Yes, him too.', done: n => n === 1 ? 'You shouted the bar. They want to know when you’re back.' : `You have shouted the bar ${n} times.` },
    { id: 'carpet', n: 'New carpet for the Kauri', price: 2500, d: 'The old one was holding the floor together.', done: () => 'The Kauri has carpet. It has already had a pint on it.' },
    { id: 'van', n: 'A van for the interclub team', price: 9000, d: 'Eleven seats, one working window.', done: () => 'The team has a van. It has your face on it. You did not ask for that.' },
    { id: 'heat', n: 'Heating at the RSA', price: 18000, d: 'It has been eleven degrees in there since 1978.', done: () => 'The RSA is warm. Two members have complained.' },
    { id: 'kids', n: 'The junior academy', price: 45000, d: 'Twelve boards, forty kids, one very tired volunteer.', done: () => 'Forty kids throw under your name on a Saturday. One of them is better than you.' },
    { id: 'wing', n: 'Your own room at the Kauri', price: 90000, d: 'The back bar, renamed. It still smells the same.', done: () => 'The back bar has your name over the door.' },
    { id: 'statue', n: 'A bronze statue out the front', price: 200000, champ: true, d: 'Likeness not guaranteed. World Champions only.', done: () => 'You are bronze, twice life size, and a seagull lives on you.' }];
  const gifts = (k, bank) => GIFTS.map(g => { const own = k.gifts && k.gifts[g.id], locked = g.champ && !C().champs(k); return { id: g.id, n: g.n, price: g.price, d: g.d, many: !!g.many, have: own ? own.n : 0, done: own ? g.done(own.n) : null, locked: !!locked, can: !locked && (!own || g.many) && (+bank || 0) >= g.price }; });
  function give(k, id, bank) { const g = GIFTS.find(x => x.id === id); if (!g) return { ok: false, why: 'Not a thing' }; if (g.champ && !C().champs(k)) return { ok: false, why: 'World Champions only' }; const own = k.gifts && k.gifts[id]; if (own && !g.many) return { ok: false, why: 'Already done' };
    if ((+bank || 0) < g.price) return { ok: false, why: 'Not enough in the bank' }; (k.gifts = k.gifts || {})[id] = { n: (own ? own.n : 0) + 1, wk: k.week | 0 }; return { ok: true, cost: g.price, bank: bank - g.price, line: g.done(k.gifts[id].n) }; }
  const given = k => GIFTS.reduce((s, g) => s + (k.gifts && k.gifts[g.id] ? k.gifts[g.id].n * g.price : 0), 0);

  /* ---------- a year, and the story ---------- */
  function stats(L) { const w = L.filter(l => l.won), a = L.filter(l => l.ma != null); const best = a.slice().sort((x, y) => y.ma - x.ma)[0] || null, worst = a.filter(l => !l.won).sort((x, y) => x.ma - y.ma)[0] || null; let run = 0, c = 0; L.forEach(l => { c = l.won ? c + 1 : 0; run = Math.max(run, c); });
    return { played: L.length, won: w.length, lost: L.length - w.length, avg: a.length ? r1(a.reduce((s, l) => s + l.ma, 0) / a.length) : null, best, worst, bl: L.reduce((m, l) => l.bl && (!m || l.bl < m) ? l.bl : m, 0), hc: L.reduce((m, l) => Math.max(m, l.hc || 0), 0), t180: L.reduce((s, l) => s + (l.t180 || 0), 0), run }; }
  function year(k, y) {
    const E = C(), L = M(k).filter(l => yr(l.wk) === y), HH = H(k).filter(h => yr(h.week) === y); if (HH.length < 3 && !HH.some(h => h.id === 'worlds' && h.fin === 'W')) return null; const s = stats(L), t = HH.filter(h => h.fin === 'W'), sorted = HH.slice().sort((a, b) => (F[b.fin] || 0) - (F[a.fin] || 0) || b.level - a.level), w = HH.find(h => h.id === 'worlds');
    const prize = HH.reduce((a, h) => a + (h.prize || 0), 0), cost = HH.reduce((a, h) => a + (h.cost || 0), 0), from = HH[0].level, to = Math.max(from, HH[HH.length - 1].level), towns = new Set(HH.map(town).filter(Boolean)).size;
    const by = {}; L.forEach(l => { if (/ & /.test(l.opp)) return; const o = by[l.opp] = by[l.opp] || { n: 0, w: 0 }; o.n++; o.w += l.won; }); const bogey = Object.keys(by).filter(n => by[n].n - by[n].w >= 2).sort((a, b) => (by[b].n - 2 * by[b].w) - (by[a].n - 2 * by[a].w))[0] || null, cust = Object.keys(by).filter(n => by[n].w >= 2 && by[n].w === by[n].n).sort((a, b) => by[b].w - by[a].w)[0] || null, ups = L.filter(l => l.won && l.ma != null && l.oa != null && l.oa - l.ma >= 4).sort((a, b) => (b.oa - b.ma) - (a.oa - a.ma))[0] || null;
    const awards = []; if (s.best) awards.push({ n: 'Night of the year', v: s.best.ma.toFixed(1) + ' average', d: `v ${s.best.opp}, ${s.best.evn}` }); if (ups) awards.push({ n: 'Robbery of the year', v: `v ${ups.opp}`, d: `They averaged ${ups.oa.toFixed(1)}. You averaged ${ups.ma.toFixed(1)}. You won` });
    if (bogey) awards.push({ n: 'Bogey player', v: bogey, d: `${by[bogey].n - by[bogey].w} losses to one person` }); if (cust) awards.push({ n: 'Best customer', v: cust, d: `Beaten ${by[cust].w} times, never once won` }); if (s.worst && s.worst.ma < (s.avg || 0) - 6) awards.push({ n: 'Best forgotten', v: s.worst.ma.toFixed(1) + ' average', d: `v ${s.worst.opp}, ${s.worst.evn}` });
    const verdict = w && w.fin === 'W' ? 'Champion of the World. There isn’t a better year than that.' : t.length >= 6 ? 'Greedy. More of that.' : to > from + 2 ? 'You started it in one world and finished it in another.' : t.length ? `${plural(t.length, 'title')}. A good year by anyone’s standards, except yours.` : s.won > s.lost ? 'More wins than losses and nothing on the shelf. Annoying.' : 'Character building. That is what they call it when you lose a lot.';
    return Object.assign({ y, n: y + 1, titles: t.map(h => ({ id: h.id, n: h.n, wk: wkOf(h.week) })), best: sorted[0] ? { id: sorted[0].id, n: sorted[0].n, fin: sorted[0].fin, finName: E.FIN_NAME[sorted[0].fin] } : null, prize, cost, from, to, fromName: E.LEVELS[from].n, toName: E.LEVELS[to].n, towns, worlds: w ? w.fin : null, worldsName: w ? E.FIN_NAME[w.fin] : null, events: HH.length, awards: awards.slice(0, 4), verdict }, { played: s.played, won: s.won, lost: s.lost, avg: s.avg, bl: s.bl, hc: s.hc, t180: s.t180, run: s.run });
  }
  const ROLE = ['who will tell people about it', 'who hit the wire', 'who had a train to catch', 'who wanted another look at it', 'who bought the next round', 'who blamed the draught', 'who shook hands properly', 'who said well played and meant it', 'who has not called', 'who is still counting'];
  function recap(k, c, name) {
    const E = C(), L = M(k), HH = H(k); if (!HH.length) return null; const s = stats(L), first = L[0] || null, w = HH.filter(h => h.id === 'worlds' && h.fin === 'W'), last = w[w.length - 1] || null, fl = last ? L.filter(l => l.ev === 'worlds' && l.rd === 'F' && l.wk === last.week)[0] || null : null, rv = rivalry(k), R = road(k).filter(x => x.state !== 'ahead');
    const beat = []; const seen = new Set(); L.slice().reverse().forEach(l => { if (l.won && !/ & /.test(l.opp) && !seen.has(l.opp)) { seen.add(l.opp); beat.push(l.opp); } });
    const prize = HH.reduce((a, h) => a + (h.prize || 0), 0), cost = HH.reduce((a, h) => a + (h.cost || 0), 0), towns = new Set(HH.map(town).filter(Boolean)).size, tt = HH.filter(h => h.fin === 'W'), cc = c || {}, played = Math.max(L.length, (cc.wins | 0) + (cc.losses | 0)), won = Math.max(s.won, cc.wins | 0);
    const out = { name: name || 'You', n: E.champs(k), week: last ? last.week : k.week, slides: [] }, add = o => out.slides.push(o);
    add({ kind: 'open', k: 'Week 1', t: 'The Kauri Arms', x: first ? `${first.opp.split(' & ')[0]} was the first person to stand next to you. You ${first.won ? 'won' : 'lost'} it, ${first.lg.join(' to ')}.` : 'Five dollars to get in, a cold pint and a borrowed oche.', opp: first ? first.opp : null });
    add({ kind: 'road', k: 'The road', t: `${plural(played, 'match', 'matches')}, ${plural(towns, 'town')}`, rows: R.map(x => ({ i: x.i, n: x.n, wk: x.wk })) });
    if (rv) add({ kind: 'rival', k: rv.stage === 'settled' ? 'Settled' : 'Unfinished', t: rv.id, x: `${rv.w} wins to you, ${rv.l} to them.`, opp: rv.id, w: rv.w, l: rv.l });
    if (s.worst) add({ kind: 'worst', k: 'The one nobody mentions', t: s.worst.ma.toFixed(1) + ' average', x: `Week ${s.worst.wk}, ${s.worst.evn}. ${s.worst.opp} won it ${s.worst.lg.slice().reverse().join(' to ')}. You came back the next week.`, opp: s.worst.opp });
    add({ kind: 'numbers', k: 'The numbers', t: `${won} won, ${Math.max(0, played - won)} lost`, rows: [['Titles', tt.length], ['Best leg', s.bl ? s.bl + ' darts' : null], ['Biggest finish', s.hc || null], ['180s', Math.max(s.t180, cc.t180 | 0) || null], ['Best night', s.best ? s.best.ma.toFixed(1) : null], ['Longest run', s.run > 1 ? s.run + ' wins' : null]].filter(r => r[1] != null) });
    add({ kind: 'money', k: 'The money', t: '$' + Math.round(prize).toLocaleString('en-NZ'), x: `$${Math.round(cost).toLocaleString('en-NZ')} of it went on entries, petrol, ferries and flights.` });
    add({ kind: 'cast', k: 'With thanks to', t: plural(beat.length, 'person', 'people') + ' you had to beat', rows: beat.slice(0, 24).map((n, i) => ({ n, r: ROLE[(hash(n) + i) % ROLE.length] })) });
    if (last) add({ kind: 'final', k: 'Alexandra Palace', t: 'World Champion', x: fl ? `${fl.opp}, in the final, ${(fl.sets || fl.lg).join(' to ')}. Jonno: “From a Thursday fill-in at the Kauri. Unreal.”` : 'Nobody left.', opp: fl ? fl.opp : null, n: out.n });
    add({ kind: 'next', k: 'What now', t: 'Champion’s Year', x: 'They all lift their game for you now. There is an invitational only champions get asked to, four other majors, and in 52 weeks somebody comes to take this off you.' });
    return out;
  }

  /* ---------- the screens owed ---------- */
  function due(k) { if (!k || k.live) return []; const E = C(), saw = k.saw || {}, out = [], hh = H(k);
    hh.forEach(h => { if (h.id !== 'worlds') return; const key = 'worlds:' + h.week; if (saw[key]) return; out.push(h.fin === 'W' ? { kind: 'recap', key, wk: h.week, first: !hh.some(x => x.id === 'worlds' && x.fin === 'W' && x.week < h.week) } : { kind: 'worlds', key, wk: h.week, fin: h.fin, finName: E.FIN_NAME[h.fin], stay: (k.level | 0) === 6 }); });
    { const r = k.rival, c = r && r.cur; if (c && !saw['riv:' + c.id]) out.push({ kind: 'rival', key: 'riv:' + c.id, wk: (c.last && c.last.wk) || k.week, id: c.id, w: c.w, l: c.l }); ((r && r.hist) || []).slice(-1).forEach(h => { if (!saw['set:' + h.id]) out.push({ kind: 'rival', key: 'set:' + h.id, wk: k.week, id: h.id, w: h.w, l: h.l, settled: true }); }); }
    const now = yr(k.week); for (let y = 0; y < now; y++) { const key = 'year:' + y; if (!saw[key] && year(k, y)) out.push({ kind: 'year', key, wk: (y + 1) * 52 + .5, y }); }
    return out.sort((a, b) => (a.kind === 'rival') - (b.kind === 'rival') || a.wk - b.wk); }
  const saw = (k, it) => { if (!k || !it || !it.key) return false; (k.saw = k.saw || {})[it.key] = 1; return true; };

  /* what a finished season is worth remembering (Season archive, Hall of Fame): read once at the rollover, plain numbers */
  function summary(k, c) { const E = C(), s = stats(M(k)), t = H(k).filter(h => h.fin === 'W'), w = H(k).filter(h => h.id === 'worlds').map(h => h.fin).sort((a, b) => (F[b] || 0) - (F[a] || 0))[0] || null, p = peak(k);
    return { level: p, levelName: E.LEVELS[Math.min(6, p)].n, champion: E.champs(k), run: E.champOf(k) ? E.champOf(k).run : 0, worlds: w, titles: t.length, majors: MAJORS.filter(m => wins(k, m[0])).length, list: list(k).filter(g => g.done).length, listOf: LIST.length, matches: Math.max(s.played, c ? (c.wins | 0) + (c.losses | 0) : 0), won: Math.max(s.won, c ? c.wins | 0 : 0), avg: s.avg, bestAvg: s.best ? s.best.ma : null, bestLeg: s.bl || null, hiCheckout: s.hc || null, n180: Math.max(s.t180, c ? c.t180 | 0 : 0), prize: H(k).reduce((a, h) => a + (h.prize || 0), 0), given: given(k), rival: (rivalry(k) || {}).id || null, week: k.week | 0 }; }

  const API = { summary, goal, road, unlocks, has, opened, roomFor, nextUnlock, list, check, nextList, LIST, champ, MAJORS, CHASE, year, recap, rivalry, finalist, tie, AUS, trot, gifts, give, given, GIFTS, due, saw, ROOMS, yearOf: yr };
  if (typeof module !== 'undefined' && module.exports) { module.exports = API; return; }

  /* ---------- the page: the same functions over the live save, and one hook after a match ---------- */
  const k0 = () => { try { const c = career(); return c && !c.run && c.circuit ? c.circuit : null; } catch (e) { return null; } }, bank = () => { try { return career().bank || 0; } catch (e) { return 0; } }, wrap = f => (...a) => { const k = k0(); return k ? f(k, ...a) : null; };
  const keep = () => { try { persist(); } catch (e) {} };
  root.TOPS_SPINE = { pure: API, LIST, GIFTS, MAJORS, AUS, goal: wrap(goal), road: wrap(road), unlocks: k => (k0() ? unlocks(k0()) : unlocks({})), has: id => { const k = k0(); return !!k && has(k, id); }, opened: id => { const k = k0(); return !!k && opened(k, id); }, nextUnlock: wrap(nextUnlock), list: wrap(list), nextList: wrap(nextList), champ: wrap(champ), year: wrap(year), rivalry: wrap(rivalry), finalist: wrap(finalist), tie: wrap(tie), trot: wrap(trot),
    summary: () => { const k = k0(); return k ? summary(k, career()) : null; }, recap: () => { const k = k0(); return k ? recap(k, career(), (typeof save !== 'undefined' && save.name) || 'You') : null; }, gifts: () => { const k = k0(); return k ? gifts(k, bank()) : []; }, given: wrap(given),
    give(id) { const k = k0(); if (!k) return { ok: false, why: 'No career' }; const r = give(k, id, bank()); if (r.ok) { career().bank = r.bank; k.bank = r.bank; keep(); try { TOPS_LOG.log('s5_give', { id, cost: r.cost }); } catch (e) {} } return r; },
    due: () => { const k = k0(); return k ? due(k) : []; }, saw(it) { const k = k0(); if (k && saw(k, it)) keep(); } };
  // a walk-on overlay never outlives the match it belongs to
  try { if (typeof showHub === 'function') { const _sh = showHub; window.showHub = showHub = function () { ['tcWalk', 's4Ent'].forEach(id => { const e = document.getElementById(id); if (e) e.remove(); }); document.body && document.body.classList.remove('tc-walking'); return _sh.apply(this, arguments); }; } } catch (e) {}
  // THE LIST uses the achievements the game already has: the same toast, the same card pick, the same grid in the Locker
  try { if (typeof ACH !== 'undefined') LIST.forEach(g => { if (!ACH.find(a => a.id === 'l_' + g.id)) ACH.push({ id: 'l_' + g.id, n: g.n, d: g.d, t: g.gold ? 'L' : g.grp === 'Climb' ? 'R' : 'E', ic: '🎯', list: 1 }); }); } catch (e) {}
  if (typeof careerAfterMatch === 'function') { const _cam = careerAfterMatch; careerAfterMatch = function () {
    try { const s0 = typeof S !== 'undefined' ? S : null, k = k0(), R = k && k.rival && k.rival.cur, o = s0 && s0.p && s0.p[1]; if (s0 && s0.s3 && R && o && R.id === (o.disp || o.name)) { s0.s5rival = R.id; if (s0.won) { const c = career(); c.rivalW = (c.rivalW || 0) + 1; achUnlock('deano'); } } } catch (e) {}
    const r = _cam.apply(this, arguments);
    try { const s0 = typeof S !== 'undefined' ? S : null, k = k0(); if (k && s0 && s0.s3 && !s0.practice) { const u0 = s0._spineU || null; s0._spineU = 1; const got = check(k); if (got.length) { keep(); got.forEach(g => { try { achUnlock('l_' + g.id); } catch (e) {} try { window.TOPS_EVENTS && TOPS_EVENTS._emit && TOPS_EVENTS._emit('tops-goal', { id: g.id, n: g.n, d: g.d, gold: g.gold }); } catch (e) {} }); }
        const res = s0.s3res; if (!u0 && res && res.up && res.up.to > s0.s3.level) { const nw = UNLOCK.filter(u => u.lvl === res.up.to); if (nw.length) try { window.TOPS_EVENTS && TOPS_EVENTS._emit && TOPS_EVENTS._emit('tops-unlock', { ids: nw.map(u => u.id), names: nw.map(u => u.n) }); } catch (e) {} } } } catch (e) { console.warn('spine', e); } return r; }; }
})(typeof window !== 'undefined' ? window : globalThis);
