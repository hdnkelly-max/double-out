/* TOPS SEASON 5 · YOUR PLACE (Career: numbers and rules; branch look-home draws it). Contract: docs/look/HOME-DATA.md.
   A clubhouse built room by room behind the Tui Tavern. Nine rooms, three levels each (rough, proper, dream). You start with the oche and one lamp: 26 things to build after that.
   Every room does something. Nothing here makes a dart fly any straighter: no throw, window, average, draw or odds is read or written.
     PRICE   by stage (the rung of the career the upgrade belongs to), so the pace holds whatever order you build in
     GATE    a career fact, never a level number: play a night, win one, reach the Opens, be on the DPNZ Tour ...
     BAR     pays for each career week you PLAY, by bar level, how full the place is and how far you have got. Never for skipped weeks. No collect button
     VISITORS  who is in tonight, from what really happened: who you beat, who beat you, your rival, your mates, the regulars. Real players never get words put in their mouths
     YARD    one exhibition night a season year: your rival, a name off the tour, or a legend. A gate, and a poster for the wall
     LOUNGE  better sponsor terms, and one more offer to choose from
     THE BIG BUILD   on the DPNZ Tour a sponsor pays to have the whole place done, once: Lodge or Penthouse. It sets the style of everything; the shed corner stays for ever
   State: career().circuit.club = { v, style, lv: {oche: 1, ...}, log: [{r, l, wk}], bar: {wk, last, total}, exh: {yr, who, won, gate}, posters: [...] }. Pure functions over k; buy, build, host and settle are the only writers. */
(function (root) {
  'use strict';
  const C = () => root.TOPS_CIRCUIT || (typeof require === 'function' ? require('./circuit.js') : null), P = () => root.TOPS_SPINE ? root.TOPS_SPINE.pure : (typeof require === 'function' ? require('./spine.js') : null);
  const H = k => (k && k.history) || [], M = k => (k && k.mlog) || [], wins = (k, f) => H(k).filter(h => h.fin === 'W' && (!f || f(h))).length, peak = k => Math.max(k.peak | 0, k.level | 0), yr = w => Math.floor((Math.max(1, w) - 1) / 52);
  const hash = s => { let h = 2166136261; for (const ch of String(s)) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619) >>> 0; } return h; }, pick = (a, s) => a[hash(s) % a.length];
  // the price of a stage: what the career pays at that rung (tools/clubsim.js prints the pacing table)
  const PRICE = [30, 70, 240, 540, 1150, 2300, 3600], ROOMX = { oche: 1, bar: 1.15, cards: .8, trophy: .95, workshop: 1, stage: 1.1, lounge: 1.3, up: 1.2, yard: 1.35 };
  const REACH = ['', 'Get out of the pub', 'Reach the Regional Opens', 'Reach the DPNZ Tour', 'Qualify for the Trans-Tasman', 'Win a Tour Card', 'Reach the Palace'];
  const at = l => ({ ok: k => peak(k) >= l, t: REACH[l] }), dpnz = l => ({ ok: k => peak(k) >= l && !!(k.club && k.club.style), t: l === 3 ? 'After the big build' : REACH[l] + ', after the big build' });
  const PLAYED = { ok: k => peak(k) > 0 || H(k).length + (k.live && (k.live.results || []).length ? 1 : 0) > 0, t: 'Play a night at the Kauri Arms' }, WON = { ok: k => wins(k) > 0 || peak(k) >= 1, t: 'Win a night, or get out of the pub' };
  const OP = /^(northland|waikato|bop|manawatu|hb|akl_open)$/, TOWNS = { ok: k => peak(k) >= 3 || new Set(H(k).filter(h => OP.test(h.id)).map(h => h.id)).size >= 4, t: 'Play four different Opens' }, LAST8 = { ok: k => peak(k) >= 3 || H(k).some(h => OP.test(h.id) && /^(W|F|SF|QF)$/.test(h.fin)), t: 'Reach the last 8 of a Regional Open' };
  /* id, name, what it is for, then a level each: [stage, gate, name, what you see, what it does] */
  const ROOMS = [
    { id: 'oche', n: 'The oche', job: 'Practice, drills and your records on the wall', lv: [
      [0, { ok: () => true, t: '' }, 'One board, one lamp', 'A board screwed to the shed wall and a line in chalk', 'Throw any time'],
      [0, PLAYED, 'A proper oche', 'Rubber mat, a real ring light, the wall behind it painted', 'Your records go up on the wall'],
      [3, dpnz(3), 'The match room', 'A raised stage oche, seats, a scoreboard that works', 'Every drill, and a crowd when you warm up']] },
    { id: 'bar', n: 'The bar', job: 'Regulars turn up. Takings every week you play', lv: [
      [0, PLAYED, 'A door on two kegs', 'A chilly bin, four stools, a string of bulbs', 'The regulars start drinking here'],
      [1, { ok: k => wins(k, h => h.id === 'pub_night' || h.id === 'kauri_cup') > 0 || peak(k) >= 1, t: 'Win a night at the Kauri Arms, or get out of the pub' }, 'Two taps and a till', 'A timber bar, taps, a telly, somewhere to lean', 'Double the takings, and opponents drop in'],
      [3, dpnz(3), 'The long bar', 'Back bar lit up, brass rail, standing room only', 'The place is full, and it pays like it']] },
    { id: 'cards', n: 'The card room', job: 'Your binder and the ones worth framing', lv: [
      [0, PLAYED, 'A table and a shoebox', 'One lamp, one table, cards in a shoebox', 'Frame three cards'],
      [2, at(2), 'Framed and lit', 'A felt table, a wall of frames', 'Frame eight cards'],
      [3, dpnz(3), 'The vault', 'Glass, brass and a light on every one', 'Frame fifteen cards']] },
    { id: 'trophy', n: 'The trophy hall', job: 'Every title you win stands here', lv: [
      [0, WON, 'A plank and two brackets', 'It holds a cup. It leans', 'Room for your first three'],
      [2, at(2), 'Lit shelves', 'Proper shelves, a light on each', 'Room for nine, and a diorama table'],
      [4, dpnz(4), 'The hall', 'A long room of glass with the Worlds plinth at the end. The plinth is empty', 'Room for all of them']] },
    { id: 'workshop', n: 'The workshop', job: 'Flight studio and the dart bench', opens: 'flights', lv: [
      [1, at(1), 'A bench and a vice', 'A bench, a vice, offcuts everywhere', 'Set up your darts'],
      [2, at(2), 'The flight press', 'A press, a light box, drawers of shafts', 'Draw your own flights'],
      [4, dpnz(4), 'The dart lab', 'Clean white benches and somebody who knows what they are doing', 'Every finish and foil']] },
    { id: 'stage', n: 'The walk-on stage', job: 'Rehearse your entrance', opens: 'walkon', lv: [
      [1, at(1), 'Two pallets and a torch', 'Pallets, a bedsheet and somebody’s torch', 'Pick a song and an entrance'],
      [2, LAST8, 'Lights and a curtain', 'A real curtain, four lights, one of them works', 'More ways to walk on'],
      [6, at(6), 'The runway', 'An LED walkway, haze, your name in lights', 'The full entrance']] },
    { id: 'lounge', n: 'The sponsor lounge', job: 'Better offers come when the place looks the part', lv: [
      [2, at(2), 'Two chairs and a banner', 'Two chairs that match, nearly, and a banner', 'Sponsors pay 15% more'],
      [3, dpnz(3), 'Leather and glasses', 'A sofa, a rug, proper glasses', 'Sponsors pay 30% more, and one more offer each time'],
      [5, dpnz(5), 'The box', 'A window over the match room and a fridge with a lock', 'Sponsors pay 45% more']] },
    { id: 'up', n: 'Upstairs', job: 'Your wardrobe, your shirts, your view', lv: [
      [3, dpnz(3), 'A bed under the roof', 'A mattress, a rail, a skylight', 'Keep three outfits'],
      [4, dpnz(4), 'A proper bedroom', 'A wardrobe, shirts on rails, a real bed', 'Keep six outfits'],
      [5, dpnz(5), 'The master suite', 'A bath with a view of the match room', 'Keep them all, and wake up smug']] },
    { id: 'yard', n: 'The yard', job: 'One exhibition night a season', lv: [
      [1, at(1), 'A barbecue and a fence', 'Half a drum, a fence, a dog that isn’t yours', 'Host your rival once a season'],
      [2, TOWNS, 'Lights and tables', 'Festoon lights, long tables, a fire pit', 'A name off the tour will come'],
      [5, dpnz(5), 'The marquee', 'A marquee, a stage, three hundred people and one toilet', 'A legend will come']] }];
  const BY = {}; ROOMS.forEach(r => { BY[r.id] = r; }); const TOTAL = ROOMS.length * 3 - 1, WORD = ['', 'Rough', 'Proper', 'Dream'];
  const fresh = () => ({ v: 1, style: null, lv: { oche: 1 }, log: [], bar: { wk: 0, last: 0, total: 0 }, exh: null, posters: [] });
  const club = k => (k && k.club && k.club.lv ? k.club : fresh()), own = (k, r) => club(k).lv[r] | 0, built = k => ROOMS.reduce((n, r) => n + own(k, r.id), 0) - 1;
  const priceOf = (r, l) => { const s = BY[r].lv[l - 1][0]; return Math.round(PRICE[s] * ROOMX[r] * (l === 3 ? 1.25 : l === 1 && s > 0 ? .85 : 1) / 5) * 5; };
  const next = (k, r) => { const l = own(k, r) + 1; if (l > 3) return null; const L = BY[r].lv[l - 1], open = L[1].ok(k); return { room: r, level: l, word: WORD[l], stage: L[0], n: L[2], see: L[3], does: L[4], price: priceOf(r, l), open: !!open, gate: open ? null : L[1].t }; };
  const spare = (k, bank) => { const E = C(); try { const L = E.LEVELS[k.level].events.filter(e => e.every < 52 && !e.needChamp && !e.needPl).map(E.cost).sort((a, b) => a - b); return Math.max(0, (+bank || 0) - (L[0] || 0) * 2); } catch (e) { return +bank || 0; } };   // money left after two more entries: what the game suggests spending
  /* 2 or 3 things to build next: open, cheapest first, never two from one room; keeps one you have not started in the list so the outline of a new room is always on the base */
  function choices(k, bank) { const o = ROOMS.map(r => next(k, r.id)).filter(x => x && x.open).sort((a, b) => a.price - b.price || a.stage - b.stage); const out = o.slice(0, 3); if (out.length === 3 && !out.some(x => x.level === 1)) { const n = o.find(x => x.level === 1); if (n) out[2] = n; } const sp = spare(k, bank); return out.map(x => Object.assign(x, { can: (+bank || 0) >= x.price, wise: sp >= x.price, short: Math.max(0, x.price - (+bank || 0)) })); }
  function buy(k, r, bank) { const n = BY[r] && next(k, r); if (!n) return { ok: false, why: BY[r] ? 'Nothing left to do in here' : 'No such room' }; if (!n.open) return { ok: false, why: n.gate }; if ((+bank || 0) < n.price) return { ok: false, why: 'You are $' + (n.price - bank) + ' short' };
    if (!k.club || !k.club.lv) k.club = fresh(); k.club.lv[r] = n.level; k.club.log.push({ r, l: n.level, wk: k.week | 0, m: M(k).length }); return { ok: true, room: r, level: n.level, n: n.n, does: n.does, cost: n.price, bank: bank - n.price, built: built(k), of: TOTAL, last: built(k) === TOTAL }; }
  /* the big build: free, once, on the DPNZ Tour. Not yet = ask again later; there is no wrong time */
  const bigBuild = k => ({ due: peak(k) >= 3 && !club(k).style, style: club(k).style, choices: [{ id: 'lodge', n: 'The Lodge', d: 'Stone, timber and a fire you can hear.' }, { id: 'penthouse', n: 'The Penthouse', d: 'Glass, marble and the whole city.' }] });
  function build(k, style) { if (peak(k) < 3) return { ok: false, why: 'Reach the DPNZ Tour' }; if (club(k).style) return { ok: false, why: 'Already built' }; if (style !== 'lodge' && style !== 'penthouse') return { ok: false, why: 'Lodge or Penthouse' }; if (!k.club || !k.club.lv) k.club = fresh(); k.club.style = style; k.club.log.push({ r: 'build', l: style, wk: k.week | 0, m: M(k).length }); return { ok: true, style }; }

  /* ---------- the bar ---------- */
  const TAKE = [[0, 0, 0], [8, 16, 16], [14, 32, 32], [34, 85, 120], [45, 120, 240], [60, 160, 360], [80, 200, 520], [100, 260, 650]];   // [bar level 1, 2, 3] by how far you have got (Pub is row 1)
  function takings(k, wk) { const b = own(k, 'bar'); if (!b) return null; const base = TAKE[Math.min(7, peak(k) + 1)][b - 1], rooms = ROOMS.reduce((n, r) => n + (own(k, r.id) ? 1 : 0), 0), w = H(k).filter(h => h.week === wk), won = w.some(h => h.fin === 'W'), full = Math.min(1.6, .8 + rooms * .08) * (won ? 1.5 : 1), wob = .9 + (hash('bar|' + wk) % 21) / 100;
    return { amt: Math.max(1, Math.round(base * full * wob)), full: Math.min(100, Math.round(full / 2.4 * 100)), won, line: won ? 'You brought a cup home. They drank to it, several times.' : full > 1.3 ? 'Standing room only.' : rooms > 4 ? 'A good night. Someone fell off a stool.' : 'Quiet. Four regulars and a dog.' }; }
  // once per career week you played: called after an event ends. Returns { amt, wk, total } or null
  function settle(k) { if (!k || !k.club || !k.club.lv) return null; const h = H(k)[H(k).length - 1]; if (!h || h.week <= (k.club.bar.wk | 0)) return null; const t = takings(k, h.week); if (!t) return null; k.club.bar = { wk: h.week, last: t.amt, total: (k.club.bar.total | 0) + t.amt }; h.bar = t.amt;   /* on the night's own record, so tonight's money can itemise it */ return Object.assign({ wk: h.week, total: k.club.bar.total }, t); }

  /* ---------- who is in tonight ---------- */
  const LOCAL = [['Jonno', 'Says he taught you everything. Won’t say what.'], ['Shazza', 'Has beaten everyone in here at least once, including you.'], ['Mack', 'Behind the bar. Allegedly working.'], ['Old Trev', 'Has not moved since Thursday.'], ['Pete the Plumber', 'Came to look at a tap. That was in March.'], ['Big Mal', 'Taking up both ends of the couch.'], ['Gaz Tapsell', 'Is explaining your grip to somebody.']];
  /* [{ id, name, why, room, line, mate? }] at most four, the same people all week. mates = names of friends who have played lately (the caller knows; they never get a line about losing) */
  function visitors(k, mates) { const wk = k.week | 0, L = M(k), out = [], inr = r => own(k, r) > 0, add = o => { if (out.length < 4 && !out.some(x => x.name === o.name)) out.push(o); }, spot = (a, s) => { const r = a.filter(inr); return r.length ? pick(r, s + wk) : 'oche'; }, single = L.filter(l => !/ & /.test(l.opp));
    (mates || []).slice(0, 2).forEach(n => add({ id: 'mate:' + n, name: n, why: 'mate', room: spot(['bar', 'yard', 'oche'], n), line: n + ' is round.', mate: true }));
    const R = k.rival && k.rival.cur, last = single[single.length - 1]; if (inr('bar') && R && hash('rv|' + wk) % 100 < 45) add({ id: 'rival', name: R.id, why: 'rival', room: 'bar', line: `Your rival is at your bar. ${R.w} to ${R.l}.` });
    if (own(k, 'bar') >= 2 && last && wk - last.wk <= 1) add({ id: 'opp', name: last.opp, why: last.won ? 'beaten' : 'winner', room: 'bar', line: last.won ? `Lost to you ${last.lg.slice().reverse().join(' to ')}. Came in anyway.` : `Beat you ${last.lg.slice().reverse().join(' to ')}. Drinking your beer.` });
    if (inr('bar')) for (let i = 0; i < 3 && out.length < (own(k, 'bar') >= 2 ? 4 : 2); i++) { const l = LOCAL[(hash('loc|' + wk) + i * 3) % LOCAL.length]; add({ id: 'local:' + l[0], name: l[0], why: 'regular', room: 'bar', line: l[1] }); }
    return out; }
  // what last night left behind: one thing, true
  function lastNight(k) { const h = H(k)[H(k).length - 1]; if (!h || (k.week | 0) - h.week > 2) return null; const F = { W: 'trophybox', F: 'photo', SF: 'photo' }; return { kind: F[h.fin] || (hash('hung|' + h.week) % 3 ? 'coat' : 'hungover'), ev: h.id, n: h.n, fin: h.fin, room: h.fin === 'W' && own(k, 'trophy') ? 'trophy' : own(k, 'bar') ? 'bar' : 'oche', line: h.fin === 'W' ? 'Still in its box.' : h.fin === 'F' || h.fin === 'SF' ? 'A new photo for the wall.' : 'Nobody is talking about it.' }; }

  /* ---------- the yard: one night a year ---------- */
  const TOURISTS = [['Luke Littler', 101], ['Michael van Gerwen', 98], ['Gerwyn Price', 97], ['Nathan Aspinall', 95], ['Stephen Bunting', 96], ['Damon Heta', 94], ['Peter Wright', 95]], LEGENDS = [['Phil Taylor', 101], ['Raymond van Barneveld', 97], ['Gary Anderson', 98], ['John Part', 92], ['Adrian Lewis', 96]];
  function yard(k) { const l = own(k, 'yard'); if (!l) return null; const y = yr(k.week), e = club(k).exh, used = !!(e && e.yr === y); const E = C(), R = k.rival && (k.rival.cur || (k.rival.hist || []).slice(-1)[0]), g = [];
    const lvAvg = Math.round((E.FIELD_CEN_S4 || E.FIELD_CEN)[k.level | 0]), gate = a => Math.round(a * [1, 1.6, 2.6, 5, 9, 14, 20][peak(k)] / 10) * 10;
    g.push({ kind: 'rival', name: R ? R.id : 'Big Mal', avg: lvAvg, gate: gate(60), win: gate(40), n: R ? 'Your rival' : 'The pub’s best' }); if (l >= 2) { const t = pick(TOURISTS, 'tour|' + y); g.push({ kind: 'tour', name: t[0], avg: t[1], gate: gate(140), win: gate(120), n: 'A name off the tour' }); } if (l >= 3) { const t = pick(LEGENDS, 'leg|' + y); g.push({ kind: 'legend', name: t[0], avg: t[1], gate: gate(260), win: gate(260), n: 'A legend' }); }
    return { open: !used && !k.live, used, why: used ? 'You have had your night. Next one is next season.' : k.live ? 'Finish the event you are in first' : null, year: y + 1, guests: g, last: e || null, legs: 7 }; }
  // the night is over: the gate is yours either way, more if you win. One poster for the wall
  function hosted(k, kind, won, score) { const Y = yard(k); if (!Y || Y.used) return null; const g = Y.guests.find(x => x.kind === kind); if (!g) return null; const amt = g.gate + (won ? g.win : 0); k.club.exh = { yr: yr(k.week), who: g.name, kind, won: won ? 1 : 0, gate: amt, wk: k.week | 0, score: score || null }; k.club.posters = (k.club.posters || []).concat({ who: g.name, won: won ? 1 : 0, yr: yr(k.week) + 1, score: score || null }).slice(-12); return { amt, who: g.name, won: !!won, line: won ? `You beat ${g.name} in your own back yard.` : `${g.name} won it. The sausages were good.` }; }

  const FRAMES = [0, 3, 8, 15], SHELF = [0, 3, 9, 40], OUTFITS = [1, 3, 6, 99];
  const perks = k => ({ frames: FRAMES[own(k, 'cards')], shelf: SHELF[own(k, 'trophy')], outfits: OUTFITS[own(k, 'up')], sponsor: [1, 1.15, 1.3, 1.45][own(k, 'lounge')], offers: own(k, 'lounge') >= 2 ? 1 : 0, drills: own(k, 'oche') >= 3 ? 'all' : own(k, 'oche') >= 2 ? 'records' : 'basic', flights: own(k, 'workshop') >= 2, walkon: own(k, 'stage') >= 1, walks: own(k, 'stage'), yard: own(k, 'yard') });
  /* everything a screen needs, in one read */
  function view(k, bank, mates) { const c = club(k); return { style: c.style || 'shed', built: built(k), of: TOTAL, done: built(k) === TOTAL, rooms: ROOMS.map(r => { const l = own(k, r.id), L = l ? r.lv[l - 1] : null; return { id: r.id, n: r.n, job: r.job, level: l, word: WORD[l], now: L ? { n: L[2], see: L[3], does: L[4] } : null, next: next(k, r.id) }; }), choices: choices(k, bank), bigBuild: bigBuild(k), bar: own(k, 'bar') ? { level: own(k, 'bar'), last: c.bar.last | 0, total: c.bar.total | 0, wk: c.bar.wk | 0 } : null, visitors: visitors(k, mates), lastNight: lastNight(k), yard: yard(k), posters: (c.posters || []).slice(), perks: perks(k) }; }
  const API = { ROOMS, PRICE, TOTAL, WORD, fresh, own, built, next, priceOf, choices, buy, bigBuild, build, takings, settle, visitors, lastNight, yard, hosted, perks, view, spare };
  if (typeof module !== 'undefined' && module.exports) { module.exports = API; return; }

  /* ---------- the page ---------- */
  const k0 = () => { try { const c = career(); return c && !c.run && c.circuit ? c.circuit : null; } catch (e) { return null; } }, bank = () => { try { return Math.floor(career().bank || 0); } catch (e) { return 0; } }, set = b => { career().bank = b; k0().bank = b; }, keep = () => { try { persist(); } catch (e) {} };
  const say = (n, d) => { try { if (root.TOPS_EVENTS && TOPS_EVENTS._emit) TOPS_EVENTS._emit(n, d); else root.dispatchEvent(new CustomEvent(n, { detail: d })); } catch (e) {} }, LOG = (n, d) => { try { TOPS_LOG.log(n, d); } catch (e) {} };
  let mates = []; const W = f => (...a) => { const k = k0(); return k ? f(k, ...a) : null; };
  const X = root.TOPS_CLUB = { pure: API, ROOMS, TOTAL, view: () => { const k = k0(); return k ? view(k, bank(), mates) : null; }, own: r => { const k = k0(); return k ? own(k, r) : 0; }, perks: W(perks), choices: () => { const k = k0(); return k ? choices(k, bank()) : []; }, yard: W(yard), setMates: a => { mates = (a || []).filter(x => typeof x === 'string').slice(0, 4); },
    buy(r) { const k = k0(); if (!k) return { ok: false, why: 'No career' }; const o = buy(k, r, bank()); if (o.ok) { set(o.bank); keep(); LOG('s5_club_buy', { r, l: o.level, cost: o.cost, n: o.built }); say('tops-club', Object.assign({ kind: 'built' }, o)); } return o; },
    build(s) { const k = k0(); if (!k) return { ok: false, why: 'No career' }; const o = build(k, s); if (o.ok) { try { root.TOPS_HOME && TOPS_HOME.setAlt && TOPS_HOME.setAlt(career(), s); } catch (e) {} keep(); LOG('s5_club_style', { s }); say('tops-club', { kind: 'style', style: s }); } return o; },
    host(kind) { const k = k0(), Y = k && yard(k); if (!Y || !Y.open) return { ok: false, why: Y ? Y.why : 'No yard yet' }; const g = Y.guests.find(x => x.kind === kind); if (!g) return { ok: false, why: 'Not coming' };
      beginMatch({ mode: 'career', tier: k.level | 0, p0: save.name || 'You', oppName: g.name, oppKey: g.name, oppAvg: g.avg, legs: Y.legs, purse: 0, fee: 0, local: true, tcExh: 'club:' + kind }); LOG('s5_club_host', { kind, who: g.name }); return { ok: true }; } };
  /* one big build, one door: until the cutaway screen is in, the old sponsor offer sheet asks the same question, so its answer is the big build and it waits for the DPNZ Tour like the rule says.
     With the new screen in (TOPS_CLUBVIEW) the old sheet never opens */
  const door = () => { try { const M0 = root.TOPS_MOVEOFFER; if (M0 && M0.due && !M0.due._club) { const d = M0.due; M0.due = function (ctx) { const r = d.apply(this, arguments), k = k0(); return r && r.offer && (root.TOPS_CLUBVIEW || !k || !bigBuild(k).due) ? { offer: false, why: root.TOPS_CLUBVIEW ? 'the new home asks' : 'the big build is on the DPNZ Tour', key: r.key } : r; }; M0.due._club = 1; }
      const H0 = root.TOPS_HOME; if (H0 && H0.setAlt && !H0.setAlt._club) { const s = H0.setAlt; H0.setAlt = function (c, id) { const r = s.apply(this, arguments); try { const k = k0(); if (k && (id === 'lodge' || id === 'penthouse')) build(k, id); } catch (e) {} return r; }; H0.setAlt._club = 1; } } catch (e) {} };
  door(); root.addEventListener && root.addEventListener('load', door);
  // the bar settles with the week; the yard's gate settles with the night
  if (typeof careerAfterMatch === 'function') { const _cam = careerAfterMatch; careerAfterMatch = function () { const r = _cam.apply(this, arguments);
    try { const s = typeof S !== 'undefined' ? S : null, k = k0(); if (k && s && s.s3 && !s.practice && !s._club && s.s3res && s.s3res.done) { s._club = 1; const t = settle(k); if (t) { set(bank() + t.amt); s.barTake = t; keep(); say('tops-club', Object.assign({ kind: 'bar' }, t)); LOG('s5_bar', { amt: t.amt, wk: t.wk }); } } } catch (e) { console.warn('club', e); } return r; }; }
  if (typeof endMatch === 'function') { const _em = endMatch; endMatch = function () { const r = _em.apply(this, arguments);
    try { const s = typeof S !== 'undefined' ? S : null, k = k0(); if (k && s && /^club:/.test(String(s.tcExh || '')) && !s._club) { s._club = 1; const p = s.p || [], g = hosted(k, s.tcExh.slice(5), !!s.won, p[0] && p[1] ? [p[0].legs | 0, p[1].legs | 0] : null); if (g) { set(bank() + g.amt); s.earned = (s.earned || 0) + g.amt; keep(); say('tops-club', Object.assign({ kind: 'yard' }, g)); LOG('s5_yard', { who: g.who, won: g.won, amt: g.amt }); } } } catch (e) { console.warn('yard', e); } return r; }; try { window.endMatch = endMatch; } catch (e) {} }
})(typeof window !== 'undefined' ? window : globalThis);
