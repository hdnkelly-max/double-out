/* TOPS ONLINE CORE (24 Dec): the match as one list. Pure functions, no DOM, no network; tests/online-core.js runs them in Node.
   WHY: three older layers (a dart queue, a board snapshot after each visit, and a server referee that never heard who won the bull) each believed they knew
   whose turn it was, and corrected each other. Here every phone keeps the same list of what happened and works the board out from it, so two phones
   that hold the same list always show the same board, and catching up after a drop is "send me what I missed".
     entry  { n: place in the list, s: seat (index in cfg.players), t: 'd' dart | 'x' left | 'b' came back, x, y, b: 1 bounce-out, a/sl/fl extras, r: why }
     cfg    { players: [{ key, name, ... }], start, legs, din, teams, bull }
   The list is a set: order in = order out (n, then x before b before d, then seat), a double is dropped, a dart from someone whose turn it is not is ignored. */
(function (root) {
  'use strict';
  const ORD = [20, 1, 18, 4, 13, 6, 10, 15, 2, 17, 3, 19, 7, 16, 8, 11, 14, 9, 12, 5];
  function hit(x, y) { const d = Math.hypot(x, y); if (d <= 6.35) return { v: 50, m: 2, n: 25, label: 'BULL', dbl: true }; if (d <= 15.9) return { v: 25, m: 1, n: 25, label: '25', dbl: false }; if (d > 170) return { v: 0, m: 0, n: 0, label: 'MISS', dbl: false };
    const a = ((Math.atan2(x, -y) * 180 / Math.PI) + 369) % 360, n = ORD[Math.floor(a / 18) % 20]; if (d >= 162) return { v: 2 * n, m: 2, n, label: 'D' + n, dbl: true }; if (d >= 99 && d <= 107) return { v: 3 * n, m: 3, n, label: 'T' + n, dbl: false }; return { v: n, m: 1, n, label: String(n), dbl: false }; }
  const one = s => s === 50 || (s >= 2 && s <= 40 && s % 2 === 0);
  const RANK = { x: 0, b: 1, d: 2 };
  const cmp = (a, b) => a.n - b.n || RANK[a.t] - RANK[b.t] || a.s - b.s;
  const id = e => e.t + e.s + ':' + e.n;
  /* everything in an entry that can change the board or what is shown, as one string: the same dart sent by two phones gives the same string */
  const num = v => Number.isFinite(+v) ? +v : 0; const key = e => [id(e), e.t === 'd' ? num(e.x) : '', e.t === 'd' ? num(e.y) : '', e.b ? 1 : 0, e.a || '', e.sl ? 1 : 0, e.fl ? 1 : 0, e.t === 'x' ? e.r || 'quit' : ''].join('|');
  /* two different records of one place in the list (a phone that forgot a dart and threw it again): the smaller one wins, compared field by field to the very end, so every phone keeps the same one whatever order they came in */
  const less = (a, b) => { const d = num(a.x) - num(b.x) || num(a.y) - num(b.y) || (a.b ? 1 : 0) - (b.b ? 1 : 0); if (d) return d < 0; return key(a) < key(b); };
  /* add entries to a list; returns how many were new or changed */
  /* an entry another phone sent is read only if it can be a real one: a whole place in the list, a seat that exists, a dart with a finite place */
  const good = (e, N) => !!e && typeof e === 'object' && e.t in RANK && Number.isInteger(e.n) && e.n >= 0 && e.n < 20000 && Number.isInteger(e.s) && e.s >= 0 && e.s < (N || 5) && (e.t !== 'd' || (Number.isFinite(e.x) && Number.isFinite(e.y)));
  function merge(list, more, N) { let add = 0; const at = {}; list.forEach((e, i) => { at[id(e)] = i; }); (Array.isArray(more) ? more : []).forEach(e => { if (!good(e, N)) return; const k = id(e), i = at[k]; if (i == null) { at[k] = list.length; list.push(e); add++; } else if (less(e, list[i])) { list[i] = e; add++; } }); if (add) list.sort(cmp); return add; }
  /* a short number for a whole list: two phones with the same count but a different entry each find out */
  const digest = list => { let h = 5381; for (const e of list) { const k = key(e); for (let i = 0; i < k.length; i++) h = (h * 33 ^ k.charCodeAt(i)) >>> 0; } return h; };
  const top = list => list.reduce((m, e) => Math.max(m, e.n), -1);
  const np = () => ({ score: 0, legs: 0, opened: false, pts: 0, darts: 0, f9pts: 0, f9darts: 0, t180: 0, coAtt: 0, coHit: 0, hf: 0, legDarts: 0, busts: 0, bestVisit: 0, bestLeg: 99, tons: 0, left: false, bull: null });
  function game(cfg, scorer) { const N = cfg.players.length, start = cfg.start || 501, need = Math.ceil((cfg.legs || 1) / 2), sc = scorer || hit;
    const G = { N, need, start, phase: cfg.bull === false ? 'leg' : 'bull', cur: cfg.bull === false ? (cfg.first || 0) % N : 0, starter: (cfg.first || 0) % N, dart: 1, visit: [], visitStart: start, p: Array.from({ length: N }, () => Object.assign(np(), { score: start })), legs: [], done: false, winner: null, walkover: false, last: null, visits: 0 };
    const mate = s => cfg.teams ? (s + 2) % 4 : -1; const mirror = s => { const m = mate(s); if (m < 0) return; ['score', 'legs', 'opened'].forEach(k => { G.p[m][k] = G.p[s][k]; }); };
    const side = s => cfg.teams ? s % 2 : s; const live = () => G.p.map((p, i) => i).filter(i => !G.p[i].left);
    const skip = () => { for (let i = 0; i < N && G.p[G.cur].left; i++) G.cur = (G.cur + 1) % N; };
    const begin = () => { G.dart = 1; G.visit = []; skip(); G.visitStart = G.p[G.cur].score; };
    const next = () => { G.cur = (G.cur + 1) % N; G.visits++; begin(); };
    const leg = () => { G.p.forEach(p => { p.score = start; p.legDarts = 0; p.opened = false; }); G.starter = (G.starter + 1) % N; G.cur = G.starter; begin(); };
    const bullNext = () => { const wait = G.p.map((p, i) => i).filter(i => !G.p[i].left && G.p[i].bull == null); if (wait.length) { G.cur = wait[0]; return; } let w = -1; G.p.forEach((p, i) => { if (!p.left && p.bull != null && (w < 0 || p.bull < G.p[w].bull)) w = i; }); if (w < 0) w = 0; G.phase = 'leg'; G.starter = w; G.cur = w; G.bullWinner = w; begin(); };
    const over = (w, wo) => { G.done = true; G.winner = w; G.walkover = !!wo; };
    /* one entry; true when it counted */
    G.apply = e => { const p = G.p[e.s]; if (!p) return false; G.last = null;
      if (e.t === 'b') { if (G.done || !p.left) return false; p.left = false; return true; }
      if (e.t === 'x') { if (G.done || p.left) return false; p.left = true; const L = live(), sides = new Set(L.map(side)); if (sides.size <= 1) { const w = L.length ? L[0] : 0; L.forEach(i => { G.p[i].legs = need; }); if (cfg.teams) G.p.forEach((q, i) => { if (side(i) === side(w)) q.legs = need; }); over(w, true); return true; }
        if (G.phase === 'bull') bullNext(); else if (G.cur === e.s) { G.dart = 1; begin(); } return true; }
      if (G.done || G.cur !== e.s) return false;
      if (G.phase === 'bull') { p.bull = +Math.hypot(e.x, e.y).toFixed(2); G.last = { seat: e.s, bull: p.bull }; bullNext(); return true; }
      let h = e.b ? { v: 0, m: 0, n: 0, label: 'BOUNCE', dbl: false } : sc(e.x, e.y); const before = p.score; if (before <= 50 && one(before)) p.coAtt++;
      let bust = false, ns = before; if (cfg.din && !p.opened) { if (h.dbl) { p.opened = true; ns = before - h.v; } else h = Object.assign({}, h, { v: 0, dbl: false, label: h.label + '·' }); } else ns = before - h.v;
      if (ns < 0 || ns === 1 || (ns === 0 && !h.dbl)) { bust = true; ns = before; } const won = ns === 0;
      p.darts++; p.legDarts++; if (p.legDarts <= 9) p.f9darts++; G.visit.push({ label: h.label, v: h.v, bust, x: e.x, y: e.y }); G.last = { seat: e.s, label: h.label, v: h.v, bust, won };
      const f9 = g => (p.legDarts - 3) < 9 ? g : 0;
      if (bust) { const rem = 3 - G.dart; p.darts += rem; p.legDarts += rem; p.f9darts += Math.max(0, Math.min(rem, 9 - (p.legDarts - rem))); p.score = G.visitStart; p.busts++; mirror(e.s); next(); return true; }
      p.score = ns; const gained = G.visitStart - ns;
      if (won) { p.pts += gained; p.f9pts += f9(gained); p.coHit++; p.hf = Math.max(p.hf, gained === G.visitStart && G.visitStart <= 170 ? G.visitStart : 0); p.legs++; p.bestLeg = Math.min(p.bestLeg, p.legDarts); p.bestVisit = Math.max(p.bestVisit, gained); if (gained >= 100) p.tons++; mirror(e.s); G.legs.push({ w: e.s, darts: p.legDarts, out: G.visitStart }); if (p.legs >= need) over(e.s); else { G.visits++; leg(); } return true; }
      if (G.dart === 3) { p.pts += gained; p.f9pts += f9(gained); p.bestVisit = Math.max(p.bestVisit, gained); p.lastVisit = gained; if (gained >= 100) p.tons++; if (gained === 180) p.t180++; mirror(e.s); next(); return true; }
      G.dart++; mirror(e.s); return true; };
    if (G.phase === 'leg') begin(); return G; }
  const fold = (cfg, list, scorer) => { const G = game(cfg, scorer); list.forEach(G.apply); return G; };

  /* ---------- the queue of unsaved results ----------
     q { get(), set(rows), have() -> Promise of the match ids already stored, put(row) -> Promise of { error } }. ms: no answer by then counts as no answer.
     The queue is read again after the network has been waited for, and only the ids that are settled leave it: a match that ended meanwhile stays in. */
  const within = (p, ms) => new Promise((ok, no) => { const t = setTimeout(() => no(new Error('no answer')), ms); Promise.resolve(p).then(v => { clearTimeout(t); ok(v); }, e => { clearTimeout(t); no(e); }); });
  const midOf = r => r && r.fmt && r.fmt.mid;
  /* 'stored': it is there (also when it was there already: unique rule 23505). 'closed': the server will never take it, the season is over. 'later': anything else */
  const verdict = er => !er ? 'stored' : String(er.code) === '23505' ? 'stored' : /season closed/i.test([er.message, er.details, er.hint].join(' ')) ? 'closed' : 'later';
  async function sendQueue(q, ms) { ms = ms || 8000; const P = q.get(); if (!P.length) return { sent: 0, closed: 0, left: 0 }; const gone = new Set(); let sent = 0, closed = 0; const drop = () => { const L = q.get(), k = L.filter(r => midOf(r) && !gone.has(midOf(r))); if (k.length !== L.length) q.set(k); return k.length; };
    try { const have = await within(q.have(), ms); for (const r0 of P) { const id = midOf(r0); if (!id || have.has(id)) { if (id) gone.add(id); continue; } const r = q.get().find(x => midOf(x) === id); if (!r) continue; /* put right, or taken out, while the ones before it were being sent */ let v = 'later'; try { v = verdict((await within(q.put(r), ms)).error); } catch (e) {} if (v === 'stored') { sent++; gone.add(id); } if (v === 'closed') { closed++; gone.add(id); } drop(); } } finally { drop(); }
    return { sent, closed, left: q.get().length }; }

  /* ---------- records: made from the saved result rows ---------- */
  const first = n => String(n || '').trim().split(/\s+/)[0] || 'Mate';
  /* one person can be in the table twice: as a Google account (u:) and as a phone that was not signed in (d:). A phone id whose first name matches exactly one account's belongs to that account. */
  function people(rows) { const nm = {}, map = {}; rows.forEach(r => (r.players || []).forEach(p => { if (p && p.pid && !(p.pid in nm)) nm[p.pid] = p.name || 'Mate'; })); const U = Object.keys(nm).filter(k => /^u:/.test(k)); const by = {}; U.forEach(k => { const f = first(nm[k]).toLowerCase(); (by[f] = by[f] || []).push(k); });
    Object.keys(nm).forEach(k => { const c = by[first(nm[k]).toLowerCase()]; map[k] = !/^u:/.test(k) && c && c.length === 1 ? c[0] : k; }); const cnt = {}; Object.values(map).filter((v, i, a) => a.indexOf(v) === i).forEach(k => { const f = first(nm[k]).toLowerCase(); cnt[f] = (cnt[f] || 0) + 1; }); const name = {}; Object.values(map).forEach(k => { const f = first(nm[k]); name[k] = cnt[f.toLowerCase()] > 1 ? String(nm[k]).trim().split(/\s+/).slice(0, 2).map((w, i) => i ? w[0] + '.' : w).join(' ') : f; });
    return { id: p => map[p] || p, name: p => name[map[p] || p] || first(nm[p]) }; }
  /* newest first in, newest first out: one row per match (a match saved by two phones counts once), pids folded to people, every row told who won */
  function clean(rows) { const P = people(rows || []), seen = {}, out = []; (rows || []).forEach(r => { const ps = (r.players || []).filter(p => p && p.pid); if (ps.length < 2) return; const m = r.fmt && r.fmt.mid; if (m) { if (seen[m]) return; seen[m] = 1; } const wt = (ps.find(p => p.pid === r.winner) || {}).team; const q = ps.map(p => ({ id: P.id(p.pid), name: P.name(p.pid), legs: +p.legs || 0, avg: +p.avg || 0, hf: +p.hf || 0, t180: +p.t180 || 0, coA: +p.coA || 0, coH: +p.coH || 0, bl: +p.bl || 0, fig: p.fig || '', pro: p.pro || '', team: p.team, won: p.pid === r.winner || (p.team != null && p.team === wt) })); if (new Set(q.map(x => x.id)).size !== q.length) return;
      out.push({ at: new Date(r.created_at || Date.now()).getTime(), n: q.length, wo: !!(r.fmt && r.fmt.wo), p: q }); }); return { rows: out, P }; }
  /* me v one other person: 1v1 matches only */
  function h2h(C, a, b) { const L = C.rows.filter(r => r.n === 2 && r.p.some(p => p.id === a) && r.p.some(p => p.id === b)).map(r => ({ at: r.at, me: r.p.find(p => p.id === a), op: r.p.find(p => p.id === b), wo: r.wo })); const w = L.filter(x => x.me.won).length; let run = 0; for (const x of L) { if (x.me.won === (L[0] && L[0].me.won)) run++; else break; }
    return { played: L.length, w, l: L.length - w, legsW: L.reduce((s, x) => s + x.me.legs, 0), legsL: L.reduce((s, x) => s + x.op.legs, 0), run: L.length ? (L[0].me.won ? run : -run) : 0, last: L.slice(0, 5).map(x => x.me.won), hist: L }; }
  /* tonight: matches in the last 14 hours, with no gap of six hours or more before them */
  function night(C, now) { const out = []; let t = now; for (const r of C.rows) { if (now - r.at > 14 * 3600e3 || t - r.at > 6 * 3600e3) break; out.push(r); t = r.at; } return out; }
  function table(rows) { const T = {}; rows.forEach(r => r.p.forEach(p => { const s = T[p.id] = T[p.id] || { id: p.id, name: p.name, p: 0, w: 0, legs: 0, av: 0, an: 0, t180: 0, hf: 0, bl: 0, bestAvg: 0, coA: 0, coH: 0, form: [], fig: '' }; s.p++; if (p.won) s.w++; s.legs += p.legs; if (p.avg > 0) { s.av += p.avg; s.an++; s.bestAvg = Math.max(s.bestAvg, p.avg); } s.t180 += p.t180; s.hf = Math.max(s.hf, p.hf <= 170 ? p.hf : 0); if (p.bl && (!s.bl || p.bl < s.bl)) s.bl = p.bl; s.coA += p.coA; s.coH += p.coH; if (s.form.length < 5) s.form.push(p.won); if (!s.fig && p.fig) s.fig = p.fig; }));
    return Object.values(T).map(s => Object.assign(s, { l: s.p - s.w, avg: s.an ? s.av / s.an : 0, pct: s.p ? s.w / s.p : 0 })); }
  const byWins = (a, b) => b.w - a.w || a.l - b.l || b.avg - a.avg; const byRate = (a, b) => (b.p >= 3) - (a.p >= 3) || b.pct - a.pct || b.w - a.w || b.avg - a.avg;
  const API = { good, within, sendQueue, verdict, hit, key, digest, merge, top, game, fold, people, clean, h2h, night, table, byWins, byRate, first, cmp, id };
  if (typeof module !== 'undefined' && module.exports) module.exports = API; else if (root.TOPS_LOOK) root.TOPS_NETCORE = API;
})(typeof window !== 'undefined' ? window : globalThis);
