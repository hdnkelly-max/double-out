/* TOPS Season 4 · THE LIVING CIRCUIT, Career's data and rules (Experience handoff wip/s4/living-circuit/HANDOFF.md, Producer 29 Nov 20:04).
   Behind ?s4=1: without the flag nothing here runs in the page. Pure functions (Node-testable, no DOM, no randomness) + a small page glue.

   Rule for all four: everything shown comes from real saves and results. Nothing is staged, nothing rigs a draw, nothing changes a throw.
   This file never touches the Circuit's calendar, draw, opponents or the throw: it only reads results after a match is over.

   1 MATCH LOG (the source of every number): one compact line per Circuit match, appended after the match (k.mlog, last 300 kept):
       { wk, ev, evn, lvl, rd, opp, oa, ma, lg:[me, them], won, hc, co, bl, t180, fmt, fin, sets?, mate? }
       (pairs: opp is "A & B", mate your partner, the averages your side's and theirs)
       wk = Circuit week the match was played in; rd = round code (G, L16, QF, SF, F ...); oa / ma = their / your 3-dart average (x01 only,
       null in cricket / killer); hc = your highest checkout in the match; co = the checkout that won the last leg (if you won it);
       bl = your best leg in darts (x01, won legs); fin = the event's finish code if this match ended your event.
   2 THE BACK PAGE: buildEdition(k, week, ctx) -> { week, lead, stories[], form[3], ticker[4..8] } from that week's log lines.
       Story order: your final or semi > an upset (average gap 8+, the lower average won) > a rival line (an existing rivalry only) >
       a record broken (your own: best leg, highest checkout, most 180s in a match, best match average) > your other results.
       Every number in the copy is read from the match log. Quotes come only from the game's own locals (never from an opponent: some
       opponents carry real players' names, and nobody real gets words put in their mouth).
   3 RIVALS (made from results, never assigned): updateRivals(state, log) -> { nemesis, banker, shadow } (at most one of each, one kind
       per opponent). Nemesis: 4+ meetings and they lead by 2+. Banker: 4+ meetings and you've won 80%+. Shadow: met in 4+ consecutive
       events. A rivalry ends when its rule has been false for 6 meetings in a row (Shadow: 4 events apart). Singles only (x01, sets,
       cricket); pairs and killer nights aren't head-to-heads.
   4 HALL OF FAME: hallOfFame(rows, me) from the mates' shared season rows (tops_history; S3 once it's in a readable view) plus your own
       save: mates[] with seasons, frame, and the records (best leg, most titles, highest checkout, furthest at the Worlds, most 180s in a
       season), each with holder and season. A field nobody has data for shows no record (never a guess).
   5 FIRST NIGHT BACK: s3Summary(career) = { name, level, levelName, titles, bestLeg, n180, worldsFurthest } from the Season 3 save, and
       firstNight(save) / markFirstNight(save): shown once per account (save.s4.firstNightSeen). */
(function (root) {
  'use strict';
  const FIN_RANK = { W: 9, F: 8, SF: 7, QF: 6, L16: 5, L32: 4, L64: 3, L128: 2, G: 1 };
  const FIN_NAME = { W: 'Winner', F: 'Runner-up', SF: 'Semi-final', QF: 'Quarter-final', L16: 'Last 16', L32: 'Last 32', L64: 'Last 64', L128: 'Last 128', G: 'Group stage' };
  const RD_NAME = { F: 'final', SF: 'semi-final', QF: 'quarter-final', L16: 'last 16', L32: 'last 32', L64: 'last 64', L128: 'last 128', G: 'group game' };
  const LEVEL_NAME = ['Pub', 'Club', 'Opens', 'DPNZ', 'Trans-Tasman', 'Tour Card', 'Palace'];
  const LOG_MAX = 300, ED_MAX = 8;   // ~200 bytes a line: 300 lines (about two seasons) + 8 editions is ~80 KB of save
  const H2H_FMT = { x01: 1, sets: 1, legs: 1, cricket: 1 };
  const r1 = x => x == null || !isFinite(x) ? null : Math.round(x * 10) / 10;
  const f1 = x => x == null ? '–' : (Math.round(x * 10) / 10).toFixed(1);
  // a stable pick: the same week and story always reads the same (no Math.random anywhere in this file)
  const hash = s => { let h = 2166136261; for (const ch of String(s)) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619) >>> 0; } return h; };
  const pick = (arr, seed) => arr[hash(seed) % arr.length];
  const fill = (t, v) => t.replace(/\{(\w+)\}/g, (m, k) => v[k] != null ? String(v[k]) : m);
  // nickname slot: a quoted nickname if the name has one ("Pete 'The Plumber'"), a known short form, else the first name
  const NICK = { 'Big Mal': 'Big Mal', 'Pete the Plumber': 'The Plumber', 'Dave Hurring': 'Davo', 'Shazza': 'Shazza' };
  const nick = n => { if (!n) return ''; if (/ & /.test(n)) return String(n).split(' & ').map(nick).join(' and '); const q = /'([^']+)'/.exec(n); if (q) return q[1]; if (NICK[n]) return NICK[n]; return String(n).split(' ')[0]; };
  const surname = n => { const p = String(n || '').replace(/'[^']*'/g, '').trim().split(/\s+/); return p.length > 1 ? p[p.length - 1] : p[0] || ''; };

  /* ---------- 1 match log ---------- */
  function logMatch(k, m) {
    if (!k || !m) return null;
    const line = { wk: m.wk | 0, ev: m.ev, evn: m.evn || m.ev, lvl: m.lvl | 0, rd: m.rd || '', opp: m.opp || 'Opponent', oa: r1(m.oa), ma: r1(m.ma), lg: [m.lg[0] | 0, m.lg[1] | 0], won: m.won ? 1 : 0,
      hc: m.hc > 0 && m.hc <= 170 ? m.hc | 0 : 0, co: m.co > 0 && m.co <= 170 ? m.co | 0 : 0, bl: m.bl > 0 && m.bl < 99 ? m.bl | 0 : 0, t180: m.t180 | 0, fmt: m.fmt || 'x01' };
    line.id = line.wk + ':' + line.ev + ':' + line.rd + ':' + (k.mlog || []).filter(x => x.wk === line.wk && x.ev === line.ev && x.rd === line.rd).length;   // a stable result id (group games repeat a round)
    if (m.mid && (k.mlog || []).some(x => x.mid === m.mid)) return null;   // the same match logged twice (a repeated callback, a reload): once only
    if (m.mid) line.mid = m.mid;
    if (m.fin) line.fin = m.fin; if (m.sets) line.sets = [m.sets[0] | 0, m.sets[1] | 0]; if (m.mate) line.mate = m.mate;
    k.mlog = (k.mlog || []).concat(line).slice(-LOG_MAX); return line;
  }
  const evKey = l => l.wk + ':' + l.ev;
  const isH2H = l => !!H2H_FMT[l.fmt || 'x01'] && !/ & /.test(l.opp || '');

  /* ---------- 3 rivals ---------- */
  function oppStats(log) {
    const by = {}; const evs = []; const evIdx = {};
    log.forEach(l => { const key = evKey(l); if (evIdx[key] == null) { evIdx[key] = evs.length; evs.push(key); } });
    log.forEach((l, i) => { if (!isH2H(l)) return; const o = by[l.opp] = by[l.opp] || { opp: l.opp, n: 0, w: 0, l: 0, lw: 0, ll: 0, bestMe: null, bestThem: null, meets: [], evs: [] };
      o.n++; if (l.won) o.w++; else o.l++; o.lw += l.lg[0]; o.ll += l.lg[1];
      if (l.ma != null) o.bestMe = Math.max(o.bestMe == null ? -1 : o.bestMe, l.ma); if (l.oa != null) o.bestThem = Math.max(o.bestThem == null ? -1 : o.bestThem, l.oa);
      o.meets.push(i); const ei = evIdx[evKey(l)]; if (o.evs[o.evs.length - 1] !== ei) o.evs.push(ei); });
    return { by, nEv: evs.length };
  }
  // the longest run of consecutive events (in your own event order) with a meeting, and the run that is still going
  const runs = (evs, nEv) => { let best = 0, cur = 0, prev = -2; evs.forEach(e => { cur = e === prev + 1 ? cur + 1 : 1; best = Math.max(best, cur); prev = e; }); const live = evs.length && evs[evs.length - 1] === nEv - 1 ? cur : 0; return { best, live, since: evs.length ? nEv - 1 - evs[evs.length - 1] : nEv }; };
  const RULE = {
    nemesis: o => o.n >= 4 && o.l - o.w >= 2,
    banker: o => o.n >= 4 && o.w / o.n >= 0.8,
    shadow: (o, nEv) => runs(o.evs, nEv).live >= 4 };
  const STRENGTH = { nemesis: o => (o.l - o.w) * 100 + o.n, banker: o => o.w / o.n * 1000 + o.n, shadow: (o, nEv) => runs(o.evs, nEv).live * 100 + o.n };
  function rivalRecord(o, kind, log, since) {
    const last5 = o.meets.slice(-5).reverse().map(i => { const l = log[i]; return { event: l.evn, wk: l.wk, rd: l.rd || null, res: l.won ? 'W' : 'L', score: (l.sets ? l.sets : l.lg).join('–'), note: noteOf(l) }; });
    return { oppId: o.opp, kind, since, h2h: { w: o.w, l: o.l }, legs: { w: o.lw, l: o.ll }, bestAvgMe: o.bestMe, bestAvgThem: o.bestThem, last5, miss: 0 };
  }
  const noteOf = l => l.rd === 'F' ? (l.won ? 'won the final' : 'lost the final') : l.co >= 100 ? l.co + ' checkout' : l.bl && l.bl <= 18 ? l.bl + '-dart leg' : l.ma != null && l.oa != null ? 'avg ' + f1(l.ma) + ' v ' + f1(l.oa) : (RD_NAME[l.rd] || '');
  // state: the previous { nemesis, banker, shadow } (or null); log: the whole match log. Returns the new state (pure).
  function updateRivals(state, log) {
    log = log || []; const prev = state || {}; const { by, nEv } = oppStats(log); const last = log[log.length - 1]; const out = { nemesis: null, banker: null, shadow: null, emerging: null };
    const taken = new Set();
    // keep the rivalries that are still true; one whose rule is false counts misses: a meeting (or, for a shadow, an event apart)
    ['nemesis', 'banker', 'shadow'].forEach(kind => { const r = prev[kind]; if (!r) return; const o = by[r.oppId]; if (!o) return;
      let miss = r.miss || 0;
      if (kind === 'shadow') { const rr = runs(o.evs, nEv); miss = rr.since; if (miss >= 4) return; }
      else if (RULE[kind](o, nEv)) miss = 0;
      else if (last && last.opp === r.oppId && isH2H(last) && (r.lastMeet == null || r.lastMeet !== log.length - 1)) { miss = (r.miss || 0) + 1; if (miss >= 6) return; }
      const rec = rivalRecord(o, kind, log, r.since); rec.miss = miss; rec.lastMeet = o.meets[o.meets.length - 1]; rec.sledged = r.sledged || []; out[kind] = rec; taken.add(r.oppId); });
    // fill an empty kind with the strongest opponent who meets the rule now. One kind per opponent, the stronger story wins: a Shadow
    // who becomes your Nemesis or Banker moves up (and the Shadow slot is filled again from whoever qualifies)
    const KINDS = ['nemesis', 'banker', 'shadow'], held = opp => KINDS.findIndex(kd => out[kd] && out[kd].oppId === opp);
    KINDS.forEach((kind, ki) => { if (out[kind]) return;
      const c = Object.values(by).filter(o => { const h = held(o.opp); return (h < 0 || h > ki) && RULE[kind](o, nEv); }).sort((a, b) => STRENGTH[kind](b, nEv) - STRENGTH[kind](a, nEv) || (a.opp < b.opp ? -1 : 1))[0];
      if (!c) return; const h = held(c.opp); if (h > ki) out[KINDS[h]] = null;
      const at = log[c.meets[c.meets.length - 1]]; const rec = rivalRecord(c, kind, log, { event: at.evn, week: at.wk }); rec.lastMeet = c.meets[c.meets.length - 1]; rec.sledged = []; out[kind] = rec; });
    if (!out.shadow) { const c = Object.values(by).filter(o => held(o.opp) < 0 && RULE.shadow(o, nEv)).sort((a, b) => STRENGTH.shadow(b, nEv) - STRENGTH.shadow(a, nEv) || (a.opp < b.opp ? -1 : 1))[0];
      if (c) { const at = log[c.meets[c.meets.length - 1]]; const rec = rivalRecord(c, 'shadow', log, { event: at.evn, week: at.wk }); rec.lastMeet = c.meets[c.meets.length - 1]; rec.sledged = []; out.shadow = rec; } }
    // EMERGING (Experience's handoff P1: you climb a level every few weeks, so 4 meetings rarely happen): an opponent you've had 2+ big
    // meetings with (a final, a semi, or a match that went to the last leg / set), not already one of the three. It follows you up the
    // levels (the log spans them). The strongest: most big meetings, then the most recent. Read only; it never touches a draw.
    { const big = l => isH2H(l) && (l.rd === 'F' || l.rd === 'SF' || decider(l));
      const c = Object.values(by).filter(o => held(o.opp) < 0 && !['nemesis', 'banker', 'shadow'].some(kd => out[kd] && out[kd].oppId === o.opp)).map(o => ({ o, b: o.meets.filter(i => big(log[i])) }))
        .filter(x => x.b.length >= 2).sort((a, b) => b.b.length - a.b.length || b.b[b.b.length - 1] - a.b[a.b.length - 1] || (a.o.opp < b.o.opp ? -1 : 1))[0];
      const pe = prev.emerging; out.emerging = null;
      if (c) { const at = log[c.b[0]]; const rec = rivalRecord(c.o, 'emerging', log, pe && pe.oppId === c.o.opp ? pe.since : { event: at.evn, week: at.wk }); rec.big = c.b.length; rec.lastMeet = c.o.meets[c.o.meets.length - 1]; rec.sledged = pe && pe.oppId === c.o.opp ? pe.sledged || [] : []; out.emerging = rec; } }
    return out; }
  const decider = l => l.sets ? Math.max(l.sets[0], l.sets[1]) > 1 && Math.abs(l.sets[0] - l.sets[1]) === 1 : Math.max(l.lg[0], l.lg[1]) > 1 && Math.abs(l.lg[0] - l.lg[1]) === 1;
  const rivalOf = (state, opp) => state ? ['nemesis', 'banker', 'shadow', 'emerging'].map(k => state[k]).find(r => r && r.oppId === opp) || null : null;

  // walk-on sledges, keyed by kind and the recent result; no line repeats within 5 meetings (rival.sledged keeps the last 5 picks)
  const SLEDGE = {
    nemesis: { wonLast: ['Lucky last time. Won’t happen twice.', 'Enjoy that one? It’s the only one you’re getting.', 'You beat me once. Write it down, it’s rare.', 'Last time was a fluke and we both know it.', 'Go on then. Do it again.', 'I’ve been waiting for this one.'],
      lostLast: ['Here for another lesson?', 'Same again, is it?', 'You know how this ends.', 'I could throw these left-handed against you.', 'Back for more. Brave.', 'Pull up a stool, this won’t take long.'],
      streak: ['How many is that now? I’ve lost count.', 'You ever beaten me twice running? Didn’t think so.', 'I’ve got your number. Literally.', 'Same result, different night.', 'Tell you what, I’ll give you a start.', 'Getting a bit one-sided, this.'] },
    banker: { wonLast: ['Not tonight, mate. Not tonight.', 'I’ve been practising. Just for you.', 'Every streak ends somewhere.', 'Your luck runs out eventually.', 'I’ve watched the tape. All of it.', 'Tonight’s different.'],
      lostLast: ['You again. Brilliant.', 'Go easy, eh?', 'Can we just call it now?', 'I drew you. Course I did.', 'Thought I’d dodged you this week.', 'Right. Let’s get it over with.'],
      streak: ['I’m due one. Surely.', 'Mum says I’ll get you one day.', 'Who keeps putting us together?', 'I’m starting to take this personally.', 'One day, mate. One day.', 'Keep a seat warm for me at the bar.'] },
    emerging: { wonLast: ['You again. Thought I’d seen the last of you.', 'Last time was close. Not tonight.', 'I remember you.', 'Bit of unfinished business, this.', 'Go on, then. Round three.', 'Haven’t forgotten last time.'],
      lostLast: ['Back for another go?', 'Last time was close. This time won’t be.', 'You’re getting to know my walk-on, eh?', 'Remember me?', 'Same again?', 'I’ve been looking forward to this.'],
      streak: ['We keep meeting at the business end.', 'It’s always you in the big ones.', 'Starting to feel personal.', 'You and me, when it matters.', 'Every big night, there you are.', 'Getting to be a habit, this.'] },
    shadow: { wonLast: ['Here we go again.', 'Every week, it’s you.', 'Starting to think you follow me round.', 'We should car-pool at this rate.', 'Same draw, same face.', 'Fancy seeing you here.'],
      lostLast: ['Back again, are we?', 'You and me, every bloody week.', 'They must love this one.', 'Couldn’t get enough last week?', 'Getting used to your walk-on music.', 'Long time no see. A week, wasn’t it?'],
      streak: ['At this point we’re flatmates.', 'Do they only have two of us on the list?', 'Our usual, then.', 'This rivalry’s got legs.', 'Same time next week?', 'I’ll save you a stool.'] } };
  function sledgeFor(rival, log) {
    if (!rival || !SLEDGE[rival.kind]) return null; const ms = (log || []).filter(l => l.opp === rival.oppId && isH2H(l)); const a = ms[ms.length - 1], b = ms[ms.length - 2];
    const key = a && b && a.won === b.won ? 'streak' : a && a.won ? 'wonLast' : 'lostLast'; const pool = SLEDGE[rival.kind][key]; const used = (rival.sledged || []).filter(x => x.k === key).map(x => x.i);
    let i = hash(rival.oppId + '|' + ms.length + '|' + key) % pool.length; for (let n = 0; n < pool.length && used.includes(i); n++) i = (i + 1) % pool.length;
    rival.sledged = (rival.sledged || []).concat({ k: key, i }).slice(-5); return { text: pool[i], key, who: rival.oppId }; }

  /* ---------- 2 the Back Page ---------- */
  // records you hold before this week (your own, from the log)
  function bests(lines) { const b = { bl: 0, hc: 0, t180: 0, ma: null };
    lines.forEach(l => { if (l.bl && (!b.bl || l.bl < b.bl)) b.bl = l.bl; if (l.hc > b.hc) b.hc = l.hc; if (l.t180 > b.t180) b.t180 = l.t180; if (l.ma != null && (b.ma == null || l.ma > b.ma)) b.ma = l.ma; }); return b; }
  const QUOTE_WHO = ['Jonno, Kauri Arms skipper', 'Shazza, Kauri Arms', 'Mack, behind the bar at the Kauri', 'A regular at the Kauri Arms'];
  const Q = {
    finalW: ['Shouted the bar, didn’t they. Fair enough too.', 'Told everyone they had it in them. Nobody listened.', 'Best night we’ve had in here in years.', 'The trophy’s going on the shelf behind the taps. Nobody touches it.'],
    finalL: ['Gutted for them. Next time.', 'So close you could smell it.', 'Runner-up’s still a cheque. Drinks are on them.', 'One dart. That’s all it was.'],
    semiW: ['Into the final. Somebody ring their mum.', 'Never in doubt. Well, a bit in doubt.', 'Big one next week. Early night, I reckon.'],
    semiL: ['Close, mate. Really close.', 'Ran out of darts at the end there.', 'They’ll be back. You can see it.'],
    upsetW: ['Nobody gave them a hope. Nobody.', 'Averages don’t win matches. Doubles do.', 'Ugly, but it counts the same.'],
    upsetL: ['Threw better and still lost. That’s darts.', 'Can’t buy a double some nights.', 'Better player on the night lost. Happens.'],
    rival: ['Those two again. Get the popcorn.', 'Bit of history there. You can feel it.', 'They don’t buy each other drinks, put it that way.'],
    record: ['Never seen them throw like that.', 'Someone frame that scorecard.', 'Talk of the bar all night, that.'],
    win: ['Job done.', 'Steady night. No complaints.', 'Kept their head when it mattered.'], loss: ['Not their night.', 'Plenty more darts to throw this season.', 'Back on the practice board this week.'] };
  // never a player in the story (Shazza drinks at the Kauri and also throws there): the quote comes from someone who wasn't on the oche
const quote = (kind, seed, players) => { const not = (players || []).map(p => String(p).split(' ')[0].toLowerCase()); const pool = QUOTE_WHO.filter(w => !not.includes(w.split(/[ ,]/)[0].toLowerCase())); return { who: pick(pool.length ? pool : QUOTE_WHO.slice(-1), seed + '|who'), text: pick(Q[kind] || Q.win, seed + '|q') }; };
  const score = l => (l.sets ? l.sets : l.lg).join('–'), unit = l => l.sets ? 'sets' : (l.fmt === 'cricket' ? 'legs of cricket' : 'legs');
  const avgLine = l => l.ma != null && l.oa != null ? `averaging ${f1(l.ma)} to ${f1(l.oa)}` : (l.fmt === 'cricket' ? 'at cricket' : '');
  function storyOf(kind, l, ctx, extra) {
    const meN = (ctx.name || 'You') + (l.mate ? ' and ' + l.mate : ''); const v = { me: meN, meNick: l.mate ? nick(ctx.name || 'You') + ' and ' + nick(l.mate) : nick(ctx.name || 'You'), opp: l.opp, oppNick: nick(l.opp), oppSur: surname(l.opp), ev: String(l.evn || '').replace(/^The /, ''), rd: RD_NAME[l.rd] || 'match', s: score(l), u: unit(l),
      ma: f1(l.ma), oa: f1(l.oa), co: l.co, hc: l.hc, bl: l.bl, t: l.t180, avg: avgLine(l) }; const seed = l.wk + '|' + l.ev + '|' + l.rd + '|' + kind;
    let H, SF, B, qk = kind, photo = 'p_bigmal';
    if (kind === 'final' || kind === 'semi') { photo = 'p_lead';
      if (kind === 'final' && l.won) { H = ['{meNick} lifts the {ev}', '{me} wins the {ev}', 'Champion: {meNick} takes the {ev}']; SF = '{me} beat {opp} {s} in the final of the {ev}.'; qk = 'finalW'; }
      else if (kind === 'final') { H = ['Heartbreak for {meNick} in the {ev} final', '{oppNick} denies {meNick} the {ev}', 'So close: {meNick} runner-up at the {ev}']; SF = '{opp} won the {ev} final {s} against {me}.'.replace('{s}', l.lg.slice().reverse().join('–')); qk = 'finalL'; }
      else if (l.won) { H = ['{meNick} into the {ev} final', '{meNick} books a final spot', 'Final bound: {meNick} sees off {oppNick}']; SF = '{me} beat {opp} {s} in the semi-final of the {ev}.'; qk = 'semiW'; }
      else { H = ['{meNick} out in the {ev} semis', 'Semi-final exit for {meNick}', '{oppNick} ends {meNick}’s {ev} run']; SF = '{opp} beat {me} {s2} in the semi-final of the {ev}.'; qk = 'semiL'; v.s2 = l.lg.slice().reverse().join('–'); } }
    else if (kind === 'upset') { const iWon = !!l.won; H = iWon ? ['Against the odds: {meNick} beats {oppNick}', '{meNick} wins ugly against {oppNick}', 'Upset at the {ev}'] : ['{oppNick} steals it from {meNick}', 'Averages don’t lie, scores do', 'Upset at the {ev}: {oppNick} edges {meNick}'];
      SF = iWon ? '{me} beat {opp} {s} at the {ev} despite averaging {ma} to {oppNick}’s {oa}.' : '{opp} beat {me} {s} at the {ev} despite averaging {oa} to {me}’s {ma}.'; if (!iWon) v.s = l.lg.slice().reverse().join('–'); qk = iWon ? 'upsetW' : 'upsetL'; }
    else if (kind === 'rival') { photo = 'p_tl_rival'; const r = extra.rival; v.w = r.h2h.w; v.l = r.h2h.l; v.kind = r.kind === 'nemesis' ? 'nemesis' : r.kind === 'banker' ? 'favourite opponent' : r.kind === 'emerging' ? 'rival in the making' : 'shadow';
      H = l.won ? ['{meNick} gets one back on {oppNick}', 'Round {n} to {meNick}', '{oppNick} again, and {meNick} again'] : ['{oppNick} does it again', '{oppNick} has {meNick}’s number', 'Round {n} to {oppNick}']; v.n = r.h2h.w + r.h2h.l;
      SF = l.won ? '{me} beat {opp} {s} at the {ev}. Head to head: {w}–{l}.' : '{opp} beat {me} {s2} at the {ev}. Head to head: {w}–{l}.'; v.s2 = l.lg.slice().reverse().join('–'); qk = 'rival'; }
    else if (kind === 'record') { const r = extra.rec; v.rv = r.v; v.rp = r.prev;
      H = { bl: ['A {rv}-dart leg for {meNick}', 'Career best: {rv} darts'], hc: ['{rv} out! {meNick}’s best finish yet', 'A {rv} checkout to remember'], t180: ['{rv} maximums in one match', 'One hundred and eighty, {rv} times'], ma: ['{meNick} averages {rv}, a career best', 'Best night yet: {rv} average'] }[r.k];
      SF = { bl: '{me} won a leg in {rv} darts against {opp} at the {ev}, beating a best of {rp}.', hc: '{me} checked out {rv} against {opp} at the {ev}, a new best (was {rp}).', t180: '{me} hit {rv} 180s against {opp} at the {ev}, a new match best (was {rp}).', ma: '{me} averaged {rv} against {opp} at the {ev}, beating a best of {rp}.' }[r.k];
      if (r.prev == null || r.prev === 0) SF = SF.replace(/, beating a best of \{rp\}\.|, a new best \(was \{rp\}\)\.|, a new match best \(was \{rp\}\)\./, ', a first.'); qk = 'record'; }
    else if (l.fmt === 'killer') { H = l.won ? ['{meNick} last one standing at {ev}', '{meNick} wins {ev}', 'Nobody left: {meNick} takes {ev}'] : ['{meNick} knocked out at {ev}', 'Out early for {meNick} at {ev}', 'No lives left for {meNick}'];
      SF = l.won ? '{me} won {ev}: everyone else out, {me} still standing.' : '{me} went out at {ev}.'; qk = l.won ? 'win' : 'loss';
      return { kind: 'win', sub: 'killer', headline: fill(pick(H, seed + '|h'), v), standfirst: fill(SF, v), body: [l.won ? 'Last one standing takes the pot.' : 'The night ends the moment your last life goes.', 'Killer: hit your own double to become a killer, then take everyone else\u2019s lives.'], quote: quote(qk, seed, []), photo, players: [ctx.name || 'You'], src: { wk: l.wk, ev: l.ev, rd: l.rd, lvl: l.lvl | 0 } }; }
    else { H = l.won ? ['{meNick} through at the {ev}', '{meNick} beats {oppNick}', 'Win for {meNick} at the {ev}'] : ['{oppNick} too good for {meNick}', '{meNick} beaten at the {ev}', 'Loss at the {ev}']; SF = l.won ? '{me} beat {opp} {s} in the {rd} of the {ev}.' : '{opp} beat {me} {s2} in the {rd} of the {ev}.'; v.s2 = l.lg.slice().reverse().join('–'); qk = l.won ? 'win' : 'loss'; }
    const body = [], s2 = l.lg.slice().reverse().join('–'), sc = l.sets ? ' in sets' : l.fmt === 'cricket' ? ' at cricket' : '';
    const avs = l.ma != null && l.oa != null; v.s2 = s2;
    if (kind !== 'upset' || !avs) body.push(fill(l.won ? '{me} won it {s}' + sc + (avs ? ', averaging {ma} to {oppNick}\u2019s {oa}.' : '.') : '{oppNick} won it {s2}' + sc + (avs ? ', averaging {oa} to {me}\u2019s {ma}.' : '.'), v));
    const mx = Math.max(l.lg[0], l.lg[1]), mn = Math.min(l.lg[0], l.lg[1]); if (!l.sets && mx > 1 && mn === mx - 1) body.push('It went to a deciding leg.');
    if (l.won && l.co) body.push(fill('{me} finished it on {co}.', v)); else if (l.hc) body.push(fill('{me}\u2019s best finish of the night: {hc}.', v));
    if (l.bl && l.won && body.length < 3) body.push(fill('{me}\u2019s quickest leg: {bl} darts.', v)); if (l.t180 && body.length < 3) body.push(fill(l.t180 === 1 ? 'One 180 from {me}.' : '{t} 180s from {me}.', v));
    const b2 = body.filter(Boolean).slice(0, 3); if (b2.length < 2) b2.push(fill('{ev}, {rd}.', v).replace(/^./, c => c.toUpperCase()));
    return { kind: kind === 'final' || kind === 'semi' ? 'win' : kind === 'result' ? 'win' : kind, sub: kind, headline: plural2(fill(pick(H, seed + '|h'), v), v, l), standfirst: fill(SF, v), body: b2, quote: quote(qk, seed, [l.opp]), photo, players: [ctx.name || 'You', l.opp], src: { wk: l.wk, ev: l.ev, rd: l.rd, lvl: l.lvl | 0 } }; }
  // pairs: 'Hayden and Tama takes' reads 'take' (the verb straight after the pair's names)
  const VERB = { lifts: 'lift', wins: 'win', takes: 'take', books: 'book', sees: 'see', gets: 'get', averages: 'average', does: 'do', has: 'have', beats: 'beat' };
  const plural2 = (h, v, l) => l.mate && v.meNick ? h.replace(new RegExp('(' + v.meNick.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + ') (' + Object.keys(VERB).join('|') + ')\\b'), (m, a, b) => a + ' ' + VERB[b]) : h;
  // ctx: { name, next: 'Next fixture text', prev: the previous edition (for the form arrows), rivals: the live rival state (else rebuilt from the log) }
  function buildEdition(k, week, ctx) {
    ctx = ctx || {}; const log = (k && k.mlog) || []; const wkL = log.filter(l => l.wk === week); if (!wkL.length) return null;
    const before = log.filter(l => l.wk < week), rv = ctx.rivals || updateRivals(null, log.filter(l => l.wk <= week)), used = new Set(), cand = [];
    const add = (kind, l, extra) => { const id = log.indexOf(l); if (used.has(id + '|' + kind)) return; cand.push({ kind, l, extra }); };
    wkL.filter(l => (l.rd === 'F' || l.rd === 'SF') && l.fmt !== 'killer').forEach(l => add(l.rd === 'F' ? 'final' : 'semi', l));
    wkL.filter(l => l.ma != null && l.oa != null && Math.abs(l.ma - l.oa) >= 8 && (l.won ? l.ma < l.oa : l.ma > l.oa)).forEach(l => add('upset', l));
    wkL.forEach(l => { const r = rivalOf(rv, l.opp); if (r && isH2H(l)) add('rival', l, { rival: r }); });
    { let b = bests(before); wkL.forEach(l => { const recs = [];
        if (l.bl && (!b.bl || l.bl < b.bl)) recs.push({ k: 'bl', v: l.bl, prev: b.bl || null }); if (l.hc >= 40 && l.hc > b.hc) recs.push({ k: 'hc', v: l.hc, prev: b.hc || null });
        if (l.t180 >= 2 && l.t180 > b.t180) recs.push({ k: 't180', v: l.t180, prev: b.t180 || null }); if (l.ma != null && before.length >= 3 && (b.ma == null || l.ma > b.ma)) recs.push({ k: 'ma', v: f1(l.ma), prev: b.ma != null ? f1(b.ma) : null });
        if (recs.length) add('record', l, { rec: recs[0] }); b = bests(before.concat(wkL.slice(0, wkL.indexOf(l) + 1))); }); }
    wkL.forEach(l => add('result', l));
    // one story per match (its best angle), in priority order; then the newest first within a kind
    const PR = { final: 0, semi: 1, upset: 2, rival: 3, record: 4, result: 5 }, seen = new Set(), picks = [];
    const recBetter = (a, b) => a.k === 'bl' ? a.v < b.v : +a.v > +b.v, bestRec = {};
    cand.filter(c => c.kind === 'record').forEach(c => { const r = c.extra.rec, b = bestRec[r.k]; if (!b || recBetter(r, b.extra.rec)) bestRec[r.k] = c; });
    const oppSeen = new Set(), heads = new Set();
    cand.sort((a, b) => PR[a.kind] - PR[b.kind] || log.indexOf(b.l) - log.indexOf(a.l)).forEach(c => { const id = log.indexOf(c.l); if (seen.has(id)) return;
      if (c.kind === 'record' && bestRec[c.extra.rec.k] !== c) return;                               // one 'best night' (per record) an edition: the best
      if ((c.kind === 'result' || c.kind === 'upset') && oppSeen.has(c.l.opp)) return;                // one result story per opponent
      seen.add(id); oppSeen.add(c.l.opp); picks.push(c); });
    const stories = picks.map(c => storyOf(c.kind, c.l, ctx, c.extra || {})).filter(st => { const h = st.headline.toLowerCase(); if (heads.has(h)) return false; heads.add(h); return true; }).slice(0, 4);
    // form: the top 3 by average over their last 5 matches (x01 matches against you; your own too; 3+ matches to qualify, topped up from the
    // rest when fewer qualify), with an arrow against last edition
    const avgs = {}; log.filter(l => l.wk <= week && l.ma != null && l.oa != null && !/ & /.test(l.opp)).forEach(l => { (avgs[ctx.name || 'You'] = avgs[ctx.name || 'You'] || []).push(l.ma); (avgs[l.opp] = avgs[l.opp] || []).push(l.oa); });
    const prevRank = {}; ((ctx.prev && ctx.prev.form) || []).forEach((f, i) => { prevRank[f.name] = i; });
    const form = Object.entries(avgs).map(([name, a]) => { const t = a.slice(-5); return { name, avg: r1(t.reduce((s, x) => s + x, 0) / t.length), n: t.length, you: name === (ctx.name || 'You') }; })
      .sort((a, b) => (b.n >= 3) - (a.n >= 3) || b.avg - a.avg || b.n - a.n || (a.name < b.name ? -1 : 1)).slice(0, 3).map((f, i) => Object.assign(f, { move: prevRank[f.name] == null ? 'new' : prevRank[f.name] > i ? 'up' : prevRank[f.name] < i ? 'down' : 'same' }));
    // ticker: the week's results, your rivals' head-to-heads, season lines from the log, the next fixture
    const tk = wkL.map(l => l.fmt === 'killer' ? `${l.evn}: ${l.won ? 'last one standing' : 'out'}` : `${l.evn} ${RD_NAME[l.rd] || ''}: ${l.won ? 'W' : 'L'} ${score(l)}${l.sets ? ' sets' : ''} v ${l.opp}${l.ma != null ? ' (avg ' + f1(l.ma) + ')' : ''}`.replace(/\s+:/, ':'));
    ['nemesis', 'banker', 'shadow', 'emerging'].forEach(kd => { const r = rv[kd]; if (r) tk.push(`${kd === 'nemesis' ? 'Nemesis' : kd === 'banker' ? 'Banker' : kd === 'shadow' ? 'Shadow' : 'Rival in the making'}: ${r.oppId} · ${r.h2h.w}–${r.h2h.l}`); });
    const upto = log.filter(l => l.wk <= week), w = upto.filter(l => l.won).length, bb = bests(upto);
    tk.push(`Season so far: ${w} win${w === 1 ? '' : 's'} from ${upto.length}`); if (bb.bl) tk.push(`Best leg so far: ${bb.bl} darts`); if (bb.hc) tk.push(`Highest checkout so far: ${bb.hc}`);
    if (ctx.next) tk.unshift('Next up: ' + ctx.next);
    const ticker = tk.slice(0, 8);
    return { id: 's4w' + week, season: 4, week, lead: stories[0], stories: stories.slice(1, 4), form, ticker }; }
  // keep the last 8 editions (newest last); one per week
  function pushEdition(k, ed) { if (!k || !ed) return null; k.gazette = (k.gazette || []).filter(e => e.week !== ed.week).concat(ed).slice(-ED_MAX); k.gazetteNew = ed.week; return ed; }

  /* ---------- 4 Hall of Fame ---------- */
  const slug = n => String(n || '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  // rows: [{ who, season, tier, title, best_leg, matches, t180?, hf?, titles?, worlds? }]; me: { name, current: <season number>, seasons: [{ s, level, titles, bestLeg, n180, hiCheckout, worldsFurthest }] }
  function hallOfFame(rows, me) {
    /* ONE FRAME PER PERSON. The same name is the same person (two accounts, two board rows): each season shows their better career. A bare first name ("Hayden") is the one full name that starts with it ("Hayden Kelly") when
       there is exactly one and the two never played the same season. You are found by your own archive id first, whatever you call yourself now. (Block S of the runbook lists such doubles before a season closes.) */
    me = me || {}; const by = {}, rk = x => x.rank > 0 ? x.rank : 999, bestOf = (a, b) => (rk(a) - rk(b) || (FIN_RANK[b.worldsFurthest] || 0) - (FIN_RANK[a.worldsFurthest] || 0) || (b.level || 0) - (a.level || 0) || (b.titles || 0) - (a.titles || 0) || (b.matches || 0) - (a.matches || 0)) <= 0 ? a : b;
    const addS = (m, x) => { const i = m.seasons.findIndex(y => y.s === x.s); if (i < 0) m.seasons.push(x); else m.seasons[i] = bestOf(m.seasons[i], x); };
    const words = n => slug(n).split('-').filter(Boolean), fuse = (to, from) => { from.seasons.forEach(x => addS(to, x)); from.pids.forEach(x => to.pids.push(x)); if (words(from.name).length > words(to.name).length) to.name = from.name; delete by[from.id]; };
    (rows || []).forEach(r => { if (!r || !r.who || !(r.matches > 0)) return; const key = slug(r.who); const m = by[key] = by[key] || { id: key, name: r.who, head: null, seasons: [], pids: [] }; if (r.pid) { m.pids.push(r.pid); if (!m.pid) m.pid = r.pid; }
      addS(m, { s: r.season | 0, mixed: r.mixed === true, level: r.tier == null ? null : r.tier | 0, title: r.title || null, titles: r.titles != null ? r.titles | 0 : null, bestLeg: r.best_leg > 0 ? r.best_leg | 0 : null, n180: r.t180 != null ? r.t180 | 0 : null, hiCheckout: r.hf > 0 ? r.hf | 0 : null, worldsFurthest: r.worlds || ((r.season | 0) < 4 && /^World Champ/i.test(r.title || '') ? 'W' : null), rank: r.rank > 0 ? r.rank | 0 : null, trophies: r.trophies != null ? r.trophies | 0 : null, worldsWon: r.worlds_won | 0,
        matches: r.matches | 0, wins: r.wins != null ? r.wins | 0 : null, avg: r.avg > 0 ? r1(+r.avg) : null, bestAvg: r.best_avg > 0 ? r1(+r.best_avg) : null }); });
    const fuller = m => { if (words(m.name).length !== 1) return null; const c = Object.values(by).filter(x => x !== m && words(x.name).length > 1 && words(x.name)[0] === words(m.name)[0]); return c.length === 1 ? c[0] : null; }, apart = (a, b) => !a.seasons.some(x => b.seasons.some(y => y.s === x.s));
    Object.values(by).forEach(m => { const f = fuller(m); if (f && apart(m, f)) fuse(f, m); });
    if (me.name) { const id = slug(me.name); let m = (me.pid && Object.values(by).find(x => x.pids.includes(me.pid))) || by[id]; if (!m) { m = { id, name: me.name, head: null, seasons: [], pids: [] }; m = fuller(m) || (by[id] = m); } if (by[id] && by[id] !== m && apart(by[id], m)) fuse(m, by[id]); m.you = true;
      (me.seasons || []).forEach(s => { const i = m.seasons.findIndex(x => x.s === s.s); const row = Object.assign({ level: null, title: null, titles: null, bestLeg: null, n180: null, hiCheckout: null, worldsFurthest: null }, i >= 0 ? m.seasons[i] : {}, Object.fromEntries(Object.entries(s).filter(([kk, v]) => v != null && !(v === 0 && i >= 0 && m.seasons[i][kk] > 0)))   // a 0 from the save never hides the server's count
      ); if (i >= 0) m.seasons[i] = row; else m.seasons.push(row); }); }
    const mates = Object.values(by); mates.forEach(m => m.seasons.sort((a, b) => a.s - b.s));
    // records: the holder and the season; ties go to the earlier season, then the name
    const all = []; mates.forEach(m => m.seasons.forEach(s => all.push({ m, s })));
    const best = (key, val, better, label, fmt) => { const c = all.filter(x => val(x.s) != null && val(x.s) !== 0); if (!c.length) return null; c.sort((a, b) => better(val(a.s), val(b.s)) || a.s.s - b.s.s || (a.m.name < b.m.name ? -1 : 1)); const t = c[0]; return { key, label, value: fmt ? fmt(val(t.s)) : val(t.s), holder: t.m.name, holderId: t.m.id, season: t.s.s }; };
    const records = [
      best('bestLeg', s => s.bestLeg, (a, b) => a - b, 'Best leg', v => v + ' darts'),
      best('titles', s => s.titles, (a, b) => b - a, 'Most titles in a season'),
      best('hiCheckout', s => s.hiCheckout, (a, b) => b - a, 'Highest checkout'),
      best('worlds', s => s.worldsFurthest ? FIN_RANK[s.worldsFurthest] : null, (a, b) => b - a, 'Furthest at the Worlds', v => FIN_NAME[Object.keys(FIN_RANK).find(k => FIN_RANK[k] === v)]),
      best('n180', s => s.n180, (a, b) => b - a, 'Most 180s in a season')].filter(Boolean);
    const holds = new Set(records.map(r => r.holderId)), cur = me.current | 0;
    mates.forEach(m => { const finished = m.seasons.filter(s => s.s !== cur || !m.you); const champ = m.seasons.some(s => s.worldsFurthest === 'W'), wf = m.seasons.some(s => s.worldsFurthest === 'F');
      m.earned = champ ? 'gold' : (holds.has(m.id) || wf) ? 'silver' : finished.length ? 'bronze' : null;
      m.frame = m.you && cur && m.seasons.some(s => s.s === cur) ? 'live' : m.earned; m.records = records.filter(r => r.holderId === m.id).map(r => r.key); });
    mates.sort((a, b) => (b.you ? 1 : 0) - (a.you ? 1 : 0) || ({ gold: 3, silver: 2, bronze: 1 }[b.earned] || 0) - ({ gold: 3, silver: 2, bronze: 1 }[a.earned] || 0) || (a.name < b.name ? -1 : 1));
    return { mates, records, missing: ['titles', 'hiCheckout', 'worlds', 'n180'].filter(k => !all.some(x => x.s[k === 'worlds' ? 'worldsFurthest' : k] != null)) }; }

  /* ---------- 5 first night back ---------- */
  // c: the career save (save.career) as Season 3 left it
  function s3Summary(c, name) {
    const k = c && c.circuit; if (!k) return null; const hist = k.history || [];
    const wins = (k.titles || []).filter(t => t.finish === 'W' && (t.season == null || t.season === 3)).length;
    const wf = hist.filter(h => h.id === 'worlds').map(h => h.fin).sort((a, b) => (FIN_RANK[b] || 0) - (FIN_RANK[a] || 0))[0] || null;
    const b = c.best || {}; const level = k.level | 0;
    return { name: name || null, level, levelName: LEVEL_NAME[level] || null, titles: wins, bestLeg: b.leg > 0 && b.leg < 99 ? b.leg : null, n180: c.t180 | 0, worldsFurthest: wf, worldsName: wf ? FIN_NAME[wf] : null, events: hist.length }; }
  // the server's Season 3 summary (tops_s3_mine) in s3Summary's shape
  const fromArchive = a => a ? { name: a.name || null, level: a.level | 0, levelName: LEVEL_NAME[a.level | 0] || null, titles: a.titles | 0, bestLeg: a.bestLeg || null, n180: a.n180 | 0,
    worldsFurthest: a.worldsFurthest || null, worldsName: a.worldsFurthest ? FIN_NAME[a.worldsFurthest] : null, events: a.events | 0, mixed: !!a.mixed, hiCheckout: a.hf || null, matches: a.matches | 0, rank: a.rank || null, of: a.of || null, pid: a.pid || null } : null;
  const firstNight = sv => { const c = sv && sv.career; const played = !!(c && c.circuit && (c.circuit.history || []).length); return { show: !!(played && !(sv.s4 && sv.s4.firstNightSeen)), played }; };
  function markFirstNight(sv) { if (!sv) return false; sv.s4 = Object.assign({}, sv.s4 || {}, { firstNightSeen: true, firstNightAt: sv.s4 && sv.s4.firstNightAt || new Date().toISOString() }); return true; }

  /* ---------- 5 COMMENTARY CAPTIONS (Hayden 7 Dec: shown in the walk-on strip, under the walk-on song) ----------
     One short narrator line while you walk on for a Circuit singles match, chosen from what the match log says about THIS opponent:
       rival   they are one of your rivals (nemesis, banker, shadow, emerging)       avenge  you lost the last time you met
       streak  you have won your last 3 or more (your form, any opponents)           repeat  you won the last time you met
       slump   you have lost your last 2 or more (any opponents)
     Never met and no run either way: no caption (the match intro card already says 'First meeting'). Order of preference: rival, avenge, streak, slump, repeat. Four lines each. Rules: the narrator speaks, nobody is quoted (some opponents carry
     real players' names); no money, average or count in a line; no line twice in a row; pairs and killer nights get none. Pure: captionFor(k, opp, last). */
  const CAP = {
    rival: ['This one has history.', 'Old rivals meet again.', 'The crowd knows this pairing.', 'Rivals share the oche again.'],
    avenge: ['Last time went their way.', 'A chance to even it up.', 'Unfinished business.', 'Time to settle the score.'],
    streak: ['On a run, and it shows.', 'You are in good form.', 'Wins are stacking up.', 'Keep the run going.'],
    slump: ['Time to turn it around.', 'One win changes the mood.', 'A fresh chance tonight.', 'Back to basics.'],
    repeat: ['You have beaten them before.', 'They will want that one back.', 'Another familiar contest.', 'You know how this one goes.']
  };

  const capHash = str => { let h = 7; for (let i = 0; i < str.length; i++) h = (h * 31 + str.charCodeAt(i)) >>> 0; return h; };
  function captionFor(k, opp, last) {
    if (!k || typeof opp !== 'string' || !opp || / & /.test(opp)) return null;
    const log = Array.isArray(k.mlog) ? k.mlog : [], met = log.filter(l => l && l.opp === opp);
    let trig = null;
    if (rivalOf(k.rivals, opp)) trig = 'rival';
    else if (met.length && !met[met.length - 1].won) trig = 'avenge';
    else if (log.length >= 3 && log.slice(-3).every(l => l && l.won)) trig = 'streak';
    else if (log.length >= 2 && log.slice(-2).every(l => l && !l.won)) trig = 'slump';
    else if (met.length) trig = 'repeat';
    if (!trig) return null;
    let i = capHash(opp + '|' + log.length) % CAP[trig].length; if (last === trig + ':' + i) i = (i + 1) % CAP[trig].length;
    return { trig, i, key: trig + ':' + i, text: CAP[trig][i] };
  }
  let capLast = null;
  function caption(k, opp) {
    let last = capLast; try { last = last || sessionStorage.getItem('tops_capseen'); } catch (e) {}
    const r = captionFor(k, opp, last); if (!r) return null;
    capLast = r.key; try { sessionStorage.setItem('tops_capseen', r.key); } catch (e) {}
    return r.text;
  }

  const API = { captionFor, CAP, logMatch, updateRivals, rivalOf, sledgeFor, buildEdition, pushEdition, hallOfFame, s3Summary, firstNight, markFirstNight, nick, RULE_TEXT: { nemesis: '4+ meetings, they lead by 2+', banker: '4+ meetings, you win 80%+', shadow: 'met in 4+ events in a row', emerging: '2+ big meetings: a final, a semi or a last-leg decider' }, LOG_MAX, ED_MAX };
  if (typeof module !== 'undefined' && module.exports) { module.exports = API; return; }

  /* ---------- page glue (?s4=1 only) ---------- */
  if (!root.TOPS_S4FLAG) { root.TOPS_LIVING = { off: true }; return; }
  const k0 = () => { try { const c = career(); return c && c.circuit ? c.circuit : null; } catch (e) { return null; } };
  // after every Circuit match: log it (week read before the result moves it on), update rivals, and when the week moved on, print the edition
  if (typeof careerAfterMatch === 'function') { const _cam = careerAfterMatch; careerAfterMatch = function () {
    const k = k0(), s0 = (typeof S !== 'undefined') ? S : null; const ok = !!(k && s0 && s0.s3 && !s0.practice && !s0.online && !s0.drill && !s0._livLogged);   // one log line per match, however many times the callback runs
    const wk = ok ? k.week : null, live = ok && k.live ? { id: k.live.id, rd: k.live.rounds[k.live.round] } : null;
    const r = _cam.apply(this, arguments);
    try { if (ok && live) { s0._livLogged = 1; const me = s0.p[0], op = s0.p[1], z = s0.s4 || {}; const ev = (window.TOPS_CIRCUIT && TOPS_CIRCUIT.eventOf(live.id)) || {};
        const x01 = !z.cr && !z.k, av = p => p && p.darts ? p.pts / p.darts * 3 : null, ll = s0.lastLegWinner;
        logMatch(k, { mid: wk + ':' + live.id + ':' + live.rd + ':' + Math.round(s0.t0 || 0), wk, ev: live.id, evn: ev.n || live.id, lvl: ev.level, rd: live.rd, opp: z.k ? 'Killer night' : (op && (op.disp || op.name)), oa: x01 ? av(op) : null, ma: x01 ? av(me) : null,
          lg: [me.legs, op ? op.legs : 0], won: !!s0.won, hc: x01 ? me.hf : 0, co: x01 && s0.won && ll && ll.name === (me.disp || me.name) ? ll.out : 0, bl: x01 ? me.bestLeg : 0, t180: x01 ? me.t180 : 0,
          fmt: z.k ? 'killer' : z.cr ? 'cricket' : z.pair ? 'pairs' : z.sets ? 'sets' : 'x01', fin: s0.s3res && s0.s3res.done ? s0.s3res.fin : null, sets: z.sets ? z.sets.won : null, mate: z.pair && me.mate ? me.mate.name : null });
        k.rivals = updateRivals(k.rivals, k.mlog);
        if (k.week !== wk) { const ed = buildEdition(k, wk, { name: (typeof save !== 'undefined' && save.name) || 'You', prev: (k.gazette || []).slice(-1)[0], rivals: k.rivals }); if (ed) pushEdition(k, ed); }
        try { persist(); } catch (e) {} try { window.dispatchEvent(new CustomEvent('tops:living', { detail: { week: wk, edition: k.gazetteNew, rivals: k.rivals } })); } catch (e) {} } } catch (e) { console.warn('living', e); }
    return r; }; }
  const rest = async q => { const r = await fetch(LB.url + '/rest/v1/' + q, { headers: { apikey: LB.key, Authorization: 'Bearer ' + LB.key } }); if (!r.ok) throw new Error(q + ' ' + r.status); return r.json(); };
  // the season in play and where the save keeps last season's summary (tc/launch.js); without a launch: Season 4's test flag, as before
  const TL = root.TOPS_LAUNCH, SN = (TL && TL.season) || 4, LF = (TL && TL.f) || { born: 'born4', sum: 's3sum' };
  const archSum = () => (typeof save !== 'undefined' && save && save[LF.sum]) || null;
  root.TOPS_LIVING = Object.assign({}, API, {
    caption: opp => caption(k0(), opp),
    log: () => (k0() || {}).mlog || [], rivals: () => { const k = k0() || {}, r = k.rivals || null; try { const g = window.TOPS_S4RIVALG && TOPS_S4RIVALG.get && TOPS_S4RIVALG.get(); if (g && !(r && ['nemesis', 'banker', 'shadow'].some(q => r[q] && r[q].oppId === g.id))) { const o = oppStats(k.mlog || []).by[g.id]; if (o) return Object.assign({ nemesis: null, banker: null, shadow: null }, r || {}, { emerging: rivalRecord(o, 'emerging', k.mlog, { event: g.since.ev, week: g.since.wk }) }); } } catch (e) {} return r; }, editions: () => (k0() || {}).gazette || [], latest: () => ((k0() || {}).gazette || []).slice(-1)[0] || null,
    seenEdition() { const k = k0(); if (k) { k.gazetteNew = null; try { persist(); } catch (e) {} } },
    rivalFor: opp => rivalOf((k0() || {}).rivals, opp), sledge: opp => { const k = k0(); const r = k && rivalOf(k.rivals, opp); const s = r ? sledgeFor(r, k.mlog) : null; if (s) try { persist(); } catch (e) {} return s; },
    // a save carries last season's summary (written by the server from the frozen archive), so these read it instead of the live career, which is this season's
    summary: () => { try { const a = archSum(); return a ? fromArchive(a) : SN > 4 ? null : s3Summary(career(), save.name); } catch (e) { return null; } },
    first: () => { const a = archSum(); return typeof save !== 'undefined' && save[LF.born] ? { show: !!(a && a.events > 0 && !(save.s4 && save.s4.firstNightSeen)), played: !!(a && a.events > 0) } : firstNight(save); },
    markFirst: () => { markFirstNight(save); try { persist(); } catch (e) {} },
    async hof() { let rows = []; const base = 'tops_history?select=who,season,tier,title,best_leg,matches', s4 = ',titles,worlds,t180,hf,mixed';
      for (const q of [SN > 4 ? base + s4 + ',pid,best_avg,wins,avg,trophies,rank,worlds_won' : '', base + s4, base].filter(Boolean)) { try { rows = await rest(q); break; } catch (e) {} }   // Season 5's columns, then Season 4's, then the first ones: whatever the server has
      // Season 3's leaderboard adds what its archive rows don't carry (W-L, averages); before Season 3 was archived it was the only readable source
      try { const has3 = rows.some(r => r.season === 3); (await rest('tops_players_s3?select=name,tier,title,best_leg,matches,wins,avg,best_avg,t180,hf')).forEach(p => {
        const h = has3 && rows.find(r => r.season === 3 && r.who === p.name); if (h) Object.assign(h, { wins: p.wins, avg: p.avg, best_avg: p.best_avg });
        else if (!has3) rows.push({ who: p.name, season: 3, tier: p.tier, title: p.title, best_leg: p.best_leg, matches: p.matches, wins: p.wins, avg: p.avg, best_avg: p.best_avg, t180: p.t180, hf: p.hf }); }); } catch (e) {}
      // your own last season comes from your save too (the server wrote it there), so your plaque is right even when the wall can't load
      const arch = archSum() ? fromArchive(archSum()) : null; let last = arch; try { if (!last && SN <= 4) last = s3Summary(career(), save.name); } catch (e) {} const b = (career() || {}).best || {};
      const seasons = []; if (last) seasons.push({ s: SN - 1, level: last.level, titles: last.titles, bestLeg: last.bestLeg, n180: last.n180, hiCheckout: arch ? last.hiCheckout || null : (b.hf > 0 ? b.hf : null), worldsFurthest: last.worldsFurthest, mixed: arch ? !!arch.mixed : undefined });
      return hallOfFame(rows, { name: (typeof lbName === 'function' ? lbName() : save.name), current: SN, seasons, pid: (archSum() || {}).pid }); } });
})(typeof window !== 'undefined' ? window : this);
