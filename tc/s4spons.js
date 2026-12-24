/* TOPS Season 4 · SPONSORS, rebuilt (Career; Hayden 4:15pm 1 Dec). Replaces the Season 2 deals (real brands, one modal on promotion) behind the S4 flag.
   WHAT: 14 fictional sponsors, two per tour level (Pub and Club fictional locals; Opens up: real dart brands, plus Loose Screw and Fat Wallet for flavour). On a promotion or a big event win two or three
   competing offers arrive on the PHONE; you pick one; one sponsor at a time. Each gives: exclusive darts (owned, never sold; shown owned in the
   shop), their logo on your shirt chest, branded flights, a branded house item, a signature walk-on from Trans-Tas up, and small CAPPED cash for
   wins, 180s and big checkouts. A contract is 10 competitive matches with one visible target: hit it = a renewal gift (cash + a card pick opened
   with the pack animation), beat it = a gift and better terms next time, miss two in a row = 'not renewed' (soft) and a smaller offer arrives
   straight away. Everything earned is kept. Anyone already signed (legacy deal) is moved to a matching sponsor on load.
   SHAPE: the old SPONSORS array (game4.js) is refilled in place with the 14 in its own shape, so sponsor(), the shop discount hook and the
   scoreboard label keep working with no game4.js change. State = save.sp (+ save.sponsor = the id). Pure rules are in TOPS_SPONSORS.RULES
   (tests/s4-spons.js). Money: every number comes from CAP[level]; the cap per contract is ~1 first prize of the level, bonuses are a few % of it.
   ENGINE: TOPS_SPONSORS.kit() = { id, brand, label, shirt, trim, flight, logo } for the shirt chest and flight print (logo file when Director's art
   exists in s3/sponsors/<id>.webp, else the label in the trim colour). DIRECTOR: 14 logos, 14 house-item sprites (tc/homeitems.js sp_*). */
(function () {
  'use strict';
  const root = typeof window !== 'undefined' ? window : globalThis;
  const FLAG = root.TOPS_LAUNCH ? !!TOPS_LAUNCH.s4 : (() => { try { const q = new URLSearchParams(location.search).get('s4'); if (q === '1' || q === '0') localStorage.setItem('tops_s4', q); return localStorage.getItem('tops_s4') === '1' || !!root.TOPS_S4BOOT; } catch (e) { return !!root.TOPS_S4BOOT; } })();
  if (!FLAG && !root.TOPS_SPONS_TEST) return;
  const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const money = n => '$' + Math.round(+n || 0).toLocaleString('en-NZ');
  const LEVELN = ['Pub', 'Club', 'Opens', 'DPNZ', 'Trans-Tas', 'Tour Card', 'Palace'];

  /* ---------- the 14 ---------- lean: cash (guaranteed per match) | perf (bigger bonuses) | gear (smaller cash, bigger gifts) */
  // [id, brand, tier, lean, target key, shirt, trim, flight, darts name, house item, walk-on (tier 4+), intro, sign-off, hit line, miss line]
  const RAW = [
    ['goldenfry', 'Golden Fry', 0, 'cash', 'wins', '#8a3a14', '#f2c14e', '#F2C14E', 'Golden Fry Battered Barrels 22g', 'Golden Fry beer fridge', null,
      'Golden Fry here, chief. Wear the crown on your chest and we’ll sling you a few bucks a night.', 'Don’t go soggy on us.', 'Crispy work, chief. Extra dim sims in the parcel.', 'A bit under-cooked, chief. We’ll leave the fryer on.'],
    ['shank', 'Shank & Sons', 0, 'gear', 'co', '#d9642a', '#2b2b2e', '#E8742A', 'Shank & Sons Spirit Level 22g', 'Shank & Sons workshop board', null,
      'Shank & Sons. Builders. Fully licensed, mostly. We’ll kit you out with tools of the trade.', 'She’ll be right.', 'Top job. We’ve thrown in something from the van.', 'Bit off true. Not our problem, strictly.'],
    ['possum', 'Possum Panel & Paint', 1, 'perf', 's180', '#2f6f73', '#cfd3d6', '#5EC4C0', 'Possum Dent Dodgers 23g', 'Possum spray-booth shelf', null,
      'Possum Panel & Paint. We fix dents and we back players who don’t make them.', 'Stay out of the bins.', 'Smooth finish. Parcel’s on the way.', 'A few dents there. We’ll buff it out.'],
    ['hokey', 'Hokey Pokey Hot Tubs', 1, 'gear', 'avg', '#e07b2a', '#f6e7c8', '#F0A04B', 'Hokey Pokey Steam Room 23g', 'Hokey Pokey hot tub', null,
      'Hokey Pokey Hot Tubs. Back the right players and everyone ends up in hot water.', 'Keep it steady, keep it warm.', 'Lovely and warm. Something damp for the parcel.', 'Gone a bit cold. Dive back in.'],
    ['shot', 'Shot', 2, 'gear', 's180', '#0c0c0c', '#F26A1B', '#F26A1B', 'Shot Warrior Spartan 22g', 'Shot trophy shelf', null,
      'Kia ora. Shot Darts here. Wear the orange and we’ll look after you.', 'Keep it tight.', 'Bang on. Something from the Shot warehouse in the parcel.', 'A bit wide of the mark. We’ll go again.'],
    ['loosescrew', 'Loose Screw Darts', 2, 'perf', 'co', '#15151a', '#D4AF37', '#D4AF37', 'Loose Screw Black Gold 23g', 'Loose Screw black-and-gold board surround', null,
      'Loose Screw Darts. Black and gold, a few screws loose. You’d fit right in.', 'Don’t lose any more screws.', 'Bang on. Something gold in the parcel.', 'Bit loose. Tighten up.'],
    ['harrows', 'Harrows', 3, 'cash', 'wins', '#14264a', '#E31B23', '#E31B23', 'Harrows Supergrip 23g', 'Harrows display cabinet', null,
      'Harrows. Proper British darts since way back. Win for us and we’ll pay for it.', 'Keep it classy.', 'Proper job. A Harrows parcel for you.', 'Not good enough. We expect better.'],
    ['reddragon', 'Red Dragon', 3, 'perf', 's180', '#c8102e', '#111111', '#D11F2A', 'Red Dragon Iceman 24g', 'Red Dragon trophy dragon', null,
      'Red Dragon here. Fire up the 180s and we’ll make it worth your while.', 'Don’t get burnt.', 'Fired up. Dragon’s hoard in the parcel.', 'Gone out. Light it again.'],
    ['unicorn', 'Unicorn', 4, 'gear', 'avg', '#5b2a86', '#E8C75A', '#A98BE0', 'Unicorn Phase 3 Gary Anderson 23g', 'Unicorn display stand', 'Seatbelt Sign',
      'Unicorn Darts. Magic on both sides of the ditch. Keep the average up.', 'Stay on the horn.', 'Magical. Something special in the parcel.', 'Lost the magic. Find it.'],
    ['bulls', 'Bull’s', 4, 'cash', 'co', '#161616', '#F6C700', '#F6C700', 'Bull’s NL Tungsten 90% 23g', 'Bull’s bullseye lamp', 'Burnout',
      'Bull’s. Right in the middle. Finish with doubles and we’ll pay up.', 'Hit the centre.', 'Dead centre. Parcel’s on the way.', 'Off the wire. Aim again.'],
    ['target', 'Target', 5, 'cash', 'avg', '#0b0b0b', '#FF2A2A', '#FF2A2A', 'Target Power 9Five Gen 6 23g', 'Target trophy case', 'Opening Bell',
      'Target Darts. The big one. Hold your average and the money’s yours.', 'Don’t miss.', 'On target. A Target parcel for you.', 'Missed the mark. We’ll review.'],
    ['winmau', 'Winmau', 5, 'perf', 's180', '#0b3d91', '#FFFFFF', '#4B8BFF', 'Winmau Diamond Plus 90% 23g', 'Winmau tournament board', 'Gnome Alone',
      'Winmau. Boards and darts the pros use. Hit 180s and we’ll be generous.', 'Keep it smooth.', 'Smooth. Parcel from Winmau on its way.', 'Rough that one. Smooth it out.'],
    ['targetpro', 'Target Signature', 6, 'gear', 'wins', '#0b0b0b', '#D4AF37', '#D4AF37', 'Target Signature Series 23g', 'Target signature cabinet', 'Wheels Up',
      'Target Signature. Palace-level darts made with the elite. Win and the kit’s yours.', 'Do us proud.', 'Elite. A signature parcel for you.', 'Not elite enough. Back to it.'],
    ['fatwallet', 'Fat Wallet Industries', 6, 'cash', 'co', '#0b0b0b', '#D4AF37', '#D4AF37', 'Fat Wallet Signature 23g', 'Fat Wallet gold trophy cabinet', 'Cash Rain',
      'Fat Wallet Industries. We don’t sponsor players, we acquire them. Gold kit, gold darts.', 'Don’t embarrass the wallet.', 'Excellent. We’ve added a little something gold.', 'Disappointing. The wallet is concerned.']
  ];
  const REAL = new Set(['shot', 'harrows', 'reddragon', 'unicorn', 'bulls', 'target', 'winmau', 'targetpro']);   // real dart brands: brand colours + name as a text wordmark, no logo file
  const LIST = RAW.map(([id, brand, tier, lean, key, shirt, trim, flight, darts, house, walk, o, tag, h, m]) => ({ id, brand, tier, lean, key, shirt, trim, flight, darts, house, walk, o, tag, h, m,
    barrel: 'sp_' + id, label: brand.toUpperCase().replace(/ & /g, ' & '), logo: REAL.has(id) ? null : 's3/sponsors/' + id + '.webp', real: REAL.has(id), cosFlight: 'flight_sp_' + id, cosWalk: walk ? 'walk_sp_' + id : null, houseId: 'sp_' + id }));
  /* BRAND KEYS (doc 31 / doc 157, TOPS 0 11 Dec): engine sponsor id -> Director's fictional brand key for the mark. Names are placeholders until they clear a
     trademark search, so code reads the KEY, never the name. The six fictional sponsors keep their own logo files (null). winmau waits for the new tier 5 brand
     (Director is adding three darts-sector brands for tiers 4 and 5); until then it has no key and falls back to its text wordmark. Marks are read from
     s4/brands/mark_<key>.svg only with ?brandmarks=1, so the default build is unchanged. */
  const BRAND_KEY = { shot: 'darts_premium', harrows: 'barrels', reddragon: 'flights', unicorn: 'apparel', bulls: 'freight', target: 'marine', targetpro: 'precision', winmau: null };
  const brandsOn = () => { try { return !!root.TOPS_BRANDMARKS || new URLSearchParams(root.location.search).get('brandmarks') === '1'; } catch (e) { return false; } };
  LIST.forEach(s => { s.brandKey = BRAND_KEY[s.id] || null; });
  const markFor = s => (s && s.brandKey && brandsOn()) ? 's4/brands/mark_' + s.brandKey + '.svg' : (s ? s.logo : null);
  const BY = Object.fromEntries(LIST.map(s => [s.id, s]));
  // real brands have no brand-named sprite (Director's are fictional logos), so their house gift is an item the catalogue already has
  const REALHOUSE = { shot: 'wd_neon', harrows: 'tr_rack', reddragon: 'wd_clock', unicorn: 'fr_gold', bulls: 'li_arm', target: 'tr_glass', winmau: 'db_blade', targetpro: 'fr_case' };

  /* ---------- pure rules ---------- */
  const CAP = [100, 350, 1000, 3000, 8000, 16000, 30000];                  // per contract, by level (about one first prize of the level)
  const LEAN = { cash: { g: 1, r: .6, c: 1 }, perf: { g: 0, r: 1.4, c: 1.2 }, gear: { g: 0, r: .5, c: .8 } };
  const LEANN = { cash: 'Guaranteed cash', perf: 'Performance bonuses', gear: 'Exclusive gear' };
  const TARGET = {   // [hit, beat] over 10 matches, by level
    wins: [[4, 6], [4, 6], [5, 7], [5, 7], [5, 7], [6, 8], [6, 8]],
    s180: [[1, 3], [2, 4], [2, 4], [3, 5], [4, 6], [5, 8], [6, 10]],
    co: [[1, 3], [2, 3], [2, 4], [3, 5], [3, 5], [4, 6], [5, 7]],
    avg: [[3, 5], [4, 6], [4, 6], [5, 7], [5, 7], [5, 7], [6, 8]] };
  const BIGCO = [50, 60, 80, 100, 100, 120, 120];                          // a 'big checkout' is this or more
  const AVGT = [48, 58, 66, 74, 82, 90, 96];                               // a 'good average' match is this or more
  const MATCHES = 10, BOOST_MAX = 2.2 /* S5: 1.6 from beating targets, the rest from the sponsor lounge (tc/club.js) */, SMALL = .6;
  const clampL = l => Math.max(0, Math.min(6, l | 0));
  const gkey = k => ({ wins: 'w', s180: 's180', co: 'co', avg: 'av' }[k]);
  function targetText(key, goal, lv) {
    return key === 'wins' ? `Win ${goal} of your next ten` : key === 's180' ? `${goal === 1 ? 'One 180' : goal + ' 180s'} in your next ten` : key === 'co' ? `${goal} checkout${goal > 1 ? 's' : ''} of ${BIGCO[lv]} or more in your next ten` : `${goal} matches at ${AVGT[lv]}+ average in your next ten`; }
  function newContract(sp, lv, boost, small, n) {
    lv = clampL(lv); const L = LEAN[sp.lean], T = TARGET[sp.key][lv], b = Math.max(1, Math.min(BOOST_MAX, boost || 1)), cap = Math.max(1, Math.round(CAP[lv] * L.c * b * (small ? SMALL : 1)));
    return { id: sp.id, lv, lean: sp.lean, key: sp.key, goal: T[0], beat: T[1], cap, earned: 0, boost: b, small: !!small, m: 0, bn: n == null ? undefined : bonusFor(sp, lv, n), g: { w: 0, s180: 0, co: 0, av: 0 },
      r: { win: Math.round(cap * .025 * L.r * (L.c ? 1 / L.c : 1)), s180: Math.round(cap * .04 * L.r / L.c), co: Math.round(cap * .03 * L.r / L.c), guar: Math.round(cap * .025 * L.g / L.c) } };
  }
  const progress = c => c.g[gkey(c.key)] | 0;
  // one match in: stats = { won, n180, bigCo (count of checkouts >= BIGCO), avgOk }; returns the cash paid (capped)
  function count(c, s) {
    c.m++; if (s.won) c.g.w++; c.g.s180 += s.n180 | 0; c.g.co += s.bigCo | 0; if (s.avgOk) c.g.av++;
    const due = c.r.guar + (s.won ? c.r.win : 0) + (s.n180 | 0) * c.r.s180 + (s.bigCo | 0) * c.r.co, pay = Math.max(0, Math.min(due, c.cap - c.earned)); c.earned += pay; return pay; }
  const result = c => { const p = progress(c); return p >= c.beat ? 'beat' : p >= c.goal ? 'hit' : 'miss'; };
  // what a result does: gift (cash + picks), the boost for the next contract, the miss streak, and whether the sponsor stays
  function settle(c, misses, boost) {
    const r = result(c); let m = misses | 0, b = boost || 1;
    if (r === 'miss') { m++; return { r, gift: 0, picks: 0, boost: 1, misses: m, stay: m < 2, small: m >= 2 }; }
    b = Math.min(Math.max(1.6, b), b + (r === 'beat' ? .2 : 0));
    return { r, gift: Math.round(CAP[c.lv] * (r === 'beat' ? .35 : .2) * (c.lean === 'gear' ? 1.5 : 1)), picks: (r === 'beat' ? 2 : 1), boost: b, misses: 0, stay: true, small: false };
  }
  /* ---------- SPONSOR LIFE (Career, Hayden's feature 5): one optional BONUS CLAUSE per new contract, and sponsor gear for your wall ----------
     A bonus clause is a small extra goal on top of the contract. Finishing it pays PRESTIGE only: it counts toward the sponsor wall gear below. It pays no cash,
     changes no stat and no opponent average. Old contracts have no clause (c.bn is undefined) and behave exactly as before. Deterministic: the clause is picked
     from the sponsor and how many contracts you have had with it. */
  const BN_KINDS = ['title', 'bigco', 'pair180', 'run', 'avg'];
  const bnHash = str => { let h = 2166136261; for (const ch of String(str)) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619) >>> 0; } return h; };
  // hand-edited or odd saves: counts are finite, non-negative whole numbers (numeric strings ok, garbage = 0); a clause that is not valid is simply inactive
  const cnt = v => { const x = Math.floor(Number(v)); return Number.isFinite(x) && x > 0 ? Math.min(x, 9999) : 0; };
  const bnOk = bn => !!bn && typeof bn === 'object' && BN_KINDS.includes(bn.k) && Number.isFinite(bn.need) && bn.need >= 1 && bn.need <= 3
    && (bn.k === 'bigco' ? Number.isFinite(bn.t) && bn.t > 0 && bn.t <= 170 : bn.k === 'avg' ? Number.isFinite(bn.t) && bn.t > 0 && bn.t <= 140 : true);
  function bonusFor(sp, lv, n) {
    const k = BN_KINDS[bnHash(sp.id + '|' + (n | 0)) % BN_KINDS.length]; lv = clampL(lv);
    return { k, need: k === 'run' ? 3 : 1, got: 0, done: false, run: 0, t: k === 'bigco' ? Math.min(170, BIGCO[lv] + 20) : k === 'avg' ? Math.min(140, AVGT[lv] + 8) : 0 };
  }
  const bonusText = bn => !bn ? '' : bn.k === 'title' ? 'Bonus clause: win an event' : bn.k === 'bigco' ? `Bonus clause: hit a ${bn.t}+ checkout` : bn.k === 'pair180' ? 'Bonus clause: two 180s in one match' : bn.k === 'run' ? 'Bonus clause: win three matches in a row' : `Bonus clause: one match at ${bn.t}+ average`;
  // one match in: st = { won, n180, bigCos:[values], avg }, ev = the event result ({ done, fin }). Returns true on the match that completes the clause.
  function bonusFeed(bn, st, ev) {
    if (!bnOk(bn) || bn.done) return false; st = st || {}; ev = ev || {}; let hit = false;
    if (bn.k === 'title') hit = !!(ev.done && ev.fin === 'W');
    else if (bn.k === 'bigco') hit = (st.bigCos || []).some(v => v >= bn.t);
    else if (bn.k === 'pair180') hit = (st.n180 | 0) >= 2;
    else if (bn.k === 'run') { bn.run = st.won ? cnt(bn.run) + 1 : 0; hit = bn.run >= bn.need; }
    else if (bn.k === 'avg') hit = (st.avg || 0) >= bn.t;
    if (hit) { bn.got = bn.need; bn.done = true; } return hit;
  }
  // sponsor gear for the home wall, by clauses completed over your whole career: the first unlocks the banner, then plaque, neon sign, board surround
  const WALL = [[1, 'banner', 'Sponsor banner'], [3, 'plaque', 'Sponsor plaque'], [6, 'neon', 'Sponsor neon sign'], [10, 'surround', 'Sponsor board surround']];
  const wallGear = (count, brand) => WALL.filter(w => cnt(count) >= w[0]).map(w => ({ id: 'spw_' + w[1], name: (brand ? brand + ' ' : '') + w[2].replace('Sponsor ', '').toLowerCase(), need: w[0] }));
  // offers for a level: the two sponsors of the level + one of the level below (never the sponsor you have)
  function offerIds(lv, haveId) {
    lv = clampL(lv); const own = LIST.filter(s => s.tier === lv && s.id !== haveId).map(s => s.id), below = lv > 0 ? LIST.filter(s => s.tier === lv - 1 && s.id !== haveId).map(s => s.id) : [];
    return own.concat(below.slice(0, 1)).slice(0, 3); }
  const LEGACY = { shot: 'shot', rd: 'reddragon', harrows: 'harrows', target: 'target', winmau: 'winmau' };
  const RULES = { cnt, bnOk, BN_KINDS, bonusFor, bonusText, bonusFeed, WALL, wallGear, CAP, LEAN, LEANN, TARGET, BIGCO, AVGT, MATCHES, BOOST_MAX, SMALL, newContract, count, result, settle, progress, offerIds, targetText, LEGACY, gkey };
  root.TOPS_SPONSORS = { LIST, BY, RULES, BRAND_KEY, markFor };
  if (typeof window === 'undefined') return;

  /* ---------- the game side ---------- */
  const T = () => window.TC_API, st = () => { try { return T() && T().st(); } catch (e) { return null; } };
  const circ = () => { try { const c = career(); return c && !c.run && c.circuit ? c : null; } catch (e) { return null; } };
  const lvNow = () => { const c = circ(); return c ? clampL(c.circuit.level) : null; };
  const state = () => { const s = save.sp = save.sp && typeof save.sp === 'object' ? save.sp : (save.sp = { v: 1, id: null, c: null, misses: 0, boost: 1, beats: 0, offers: null, got: {}, hist: [], mt: 0, offerMt: -99, bw: 0 }); s.got = s.got || {}; s.bw = cnt(s.bw); s.hist = s.hist || []; return s; };
  const keep = () => { try { persist(); } catch (e) {} };
  const now = () => { const s = save.sp; return s && s.id ? BY[s.id] : null; };
  const note = m => { try { const d = document.createElement('div'); d.className = 's4sp-note'; d.setAttribute('role', 'status'); d.textContent = m; document.body.appendChild(d); setTimeout(() => d.remove(), 4200); } catch (e) {} };

  // the old array, refilled in its own shape (sponsor(), the scoreboard label and the shop hook keep working; no cash per match here, the contract pays)
  try { if (typeof SPONSORS !== 'undefined') { SPONSORS.length = 0; LIST.forEach(s => SPONSORS.push({ id: s.id, brand: s.brand, from: s.brand, tier: s.tier, disc: 0, perMatch: 0, free: {}, lines: [s.o], label: s.label })); } } catch (e) {}
  // the exclusive darts: owned, never sold (TOPS_GATE.EXCL keeps them out of the shop's buy list)
  try { if (typeof BARRELS !== 'undefined') LIST.forEach(s => { if (!BARRELS.some(b => b.id === s.barrel)) BARRELS.push({ id: s.barrel, n: s.darts, brand: s.brand, s: s.brand + ' sponsor set. Not sold in any shop.', base: 4.2, tol: 1.1, sway: .74, price: 0 }); if (window.TOPS_GATE && TOPS_GATE.EXCL) TOPS_GATE.EXCL[s.barrel] = s.id; }); } catch (e) {}
  const cosReady = () => { const D = T() && T().D; if (!D || D.COS.flight_sp_goldenfry) return !!D; LIST.forEach(s => { D.COS[s.cosFlight] = { slot: 'flight', n: s.brand + ' flights', kind: 'kit', flight: s.flight }; if (s.cosWalk) D.COS[s.cosWalk] = { slot: 'walkon', n: s.walk + ' (' + s.brand + ' walk-on)', kind: 'cel' }; }); return true; };

  /* ---------- grants (idempotent: what a sponsor already gave you stays given) ---------- */
  function grantKit(s, equip) {
    const sp = state(), g = sp.got[s.id] = sp.got[s.id] || {}, out = [];
    if (!g.darts) { if (!save.owned.includes(s.barrel)) save.owned.push(s.barrel); g.darts = 1; out.push(s.darts); }
    if (equip && save.owned.includes(s.barrel)) save.barrel = s.barrel;
    try { if (cosReady() && st()) { const t = st();
      if (!g.flight) { t.unl[s.cosFlight] = t.unl[s.cosFlight] || { at: Date.now(), src: 'sponsor:' + s.id }; g.flight = 1; out.push(s.brand + ' flights'); }
      if (equip && T().equip) T().equip(s.cosFlight);
      if (s.cosWalk && !g.walk) { t.unl[s.cosWalk] = t.unl[s.cosWalk] || { at: Date.now(), src: 'sponsor:' + s.id }; g.walk = 1; out.push(s.walk + ' walk-on'); } } } catch (e) {}
    try { const H = window.TOPS_HOMEITEMS, c = career(); if (H && H.grant && c && !g.house) { const rid = REALHOUSE[s.id]; let ok = false;
        if (rid) { const h = H.stateOf(c), x = H.BY[rid]; if (x) { if (!h.owned.includes(rid)) { h.owned.push(rid); h.log.push({ week: c.circuit ? c.circuit.week : null, what: x.n, price: 0, item: rid, from: 'sponsor' }); } ok = true; } }
        else { const r = H.grant(c, s.houseId, 'sponsor'); ok = !!(r && r.ok); }
        if (ok) { g.house = 1; out.push(rid ? H.BY[rid].n : s.house); } } } catch (e) {}
    if (!g.shirt) { g.shirt = 1; out.push(s.brand + ' shirt'); }
    return out; }
  function parcel(s, items, why, picks) {
    const sp = state(); let n = 0;
    try { for (let i = 0; i < (picks || 0); i++) if (T() && T().award && T().award('sp:' + s.id + ':' + why + ':' + (sp.mt) + ':' + i, 'level', s.brand + ' parcel')) n++; } catch (e) {}
    showParcel(s, items, n); }

  /* ---------- the flow ---------- */
  function sign(id, boost, small, quiet) {
    const s = BY[id], c = circ(); if (!s || !c) return false; const sp = state(), lv = clampL(c.circuit.level), first = !sp.got[s.id];
    const left = sp.id && sp.id !== id && sp.c && sp.c.m < MATCHES ? BY[sp.id] : null;
    sp.id = id; save.sponsor = id; sp.c = newContract(s, lv, boost != null ? boost : sp.boost, small, sp.hist.length); sp.offers = null;
    const items = grantKit(s, !quiet); sp.hist.push({ id, lv, at: Date.now(), small: !!small });
    keep(); if (!quiet) { parcel(s, items, 'sign', first ? 1 : 0); note('Signed with ' + s.brand + (left ? '. ' + left.brand + ' wave goodbye; the kit is yours.' : '')); }
    try { V.setPlayerLook(save.look, save.flight, save.name, c.tier); } catch (e) {}
    try { window.dispatchEvent(new Event('tops-sponsor-change')); } catch (e) {}
    try { TOPS_RB.render(); } catch (e) {} return true; }
  function makeOffers(why, small) {
    const c = circ(), sp = state(); if (!c) return false; const lv = lvNow(); let ids = small ? offerIds(Math.max(0, lv - 1), sp.id).slice(0, 1) : offerIds(lv, sp.id);
    if (!ids.length) ids = offerIds(lv, null).slice(0, 2); if (!ids.length) return false;
    let lg = 1; try { const k = root.TOPS_CLUB && TOPS_CLUB.perks(); if (k && !small) { lg = k.sponsor || 1; if (k.offers) { const x = LIST.find(s => s.tier === Math.min(6, lv + 1) && s.id !== sp.id && !ids.includes(s.id)); if (x) ids = ids.concat(x.id); } } } catch (e) {}   // S5: what the lounge is for
    sp.offers = { at: Date.now(), why, lv, list: ids.map(id => ({ id, boost: small ? 1 : Math.min(BOOST_MAX, Math.max(1, Math.min(1.6, sp.boost || 1)) * lg), small: !!small })) }; sp.offerMt = sp.mt; keep();
    note(small ? 'A smaller sponsor offer is on your phone' : ids.length + ' sponsor offers on your phone'); try { TOPS_RB.render(); } catch (e) {} return true; }
  function endContract() {
    const sp = state(), c = sp.c, s = BY[sp.id]; if (!c || !s) return; const r = settle(c, sp.misses, sp.boost);
    sp.misses = r.misses; sp.boost = r.boost; if (r.r === 'beat') sp.beats = (sp.beats | 0) + 1; sp.hist.push({ id: s.id, res: r.r, p: progress(c), at: Date.now(), earned: c.earned });
    const bank = circ(); if (r.gift && bank) bank.bank = (bank.bank || 0) + r.gift;
    if (r.r === 'miss') {
      if (r.stay) { sp.c = newContract(s, lvNow(), 1, false, sp.hist.length); note(s.brand + ': ' + s.m + ' One more like that and we’ll look elsewhere.'); }
      else { sp.id = null; save.sponsor = null; sp.c = null; note(s.brand + ' won’t be renewing this time. Thanks for the memories. You keep everything.'); makeOffers('miss', true); }
    } else {
      sp.c = newContract(s, lvNow(), sp.boost, false, sp.hist.length);
      const items = [r.gift ? money(r.gift) + ' bonus' : null, r.r === 'beat' ? 'Better terms next time' : null].filter(Boolean);
      parcel(s, items, 'renew' + sp.hist.length, r.picks); note(s.brand + ': ' + s.h); if (r.r === 'beat') makeOffers('beat', false);
    }
    keep(); try { V.setPlayerLook(save.look, save.flight, save.name, (circ() || {}).tier); window.dispatchEvent(new Event('tops-sponsor-change')); } catch (e) {} }
  // one finished Circuit match: st = { won, n180, bigCos:[checkout values], avg }, r = the event result from tops:s3 ({ done, fin, up })
  function feed(st, r) {
    try { const c = circ(); if (!c) return; const sp = state(); r = r || {};
      sp.mt = (sp.mt | 0) + 1; const cc = sp.c;
      if (cc && sp.id) {
        const pay = count(cc, { won: !!st.won, n180: st.n180 | 0, bigCo: (st.bigCos || []).filter(v => v >= BIGCO[cc.lv]).length, avgOk: (st.avg || 0) >= AVGT[cc.lv] });
        if (pay) c.bank = (c.bank || 0) + pay;
        if (cc.bn && !cc.bn.done && bonusFeed(cc.bn, st, r)) { sp.bw = cnt(sp.bw) + 1; const sx = BY[sp.id]; note((sx ? sx.brand + ': ' : '') + 'Bonus clause met. Sponsor gear for your wall.'); }   // prestige only: no cash, no stat
        if (cc.m >= MATCHES) endContract(); }
      const promoted = !!(r.up && typeof r.up.to === 'number'), mid = !sp.id || (sp.c && sp.c.m >= 4);
      if (!sp.offers && (promoted || (r.done && r.fin === 'W' && mid && sp.mt - (sp.offerMt | 0) >= 6))) makeOffers(promoted ? 'promo' : 'win', false);
      keep(); try { const a = document.getElementById('rbApp'); if (a && !a.hidden) TOPS_RB.render(); } catch (e) {}
    } catch (e) { try { console.warn('s4spons', e); } catch (x) {} } }
  function onMatch(ev) {
    try { if (typeof S === 'undefined' || !S || !S.s3 || S.practice) return; const me = S.p && S.p[0]; if (!me) return;
      feed({ won: !!S.won, n180: me.t180 || 0, bigCos: (me.olog || []).map(o => o && o[0]), avg: me.darts ? me.pts / me.darts * 3 : 0 }, (ev && ev.detail) || {});
    } catch (e) {} }
  if (typeof window !== 'undefined') window.addEventListener('tops:s3', onMatch);

  // a signed player on an old deal: the matching sponsor, its kit and logo on load; the old deal's reserved gift is handed over (everything earned is kept)
  function migrate() {
    try { if (!save || !circ()) return; const sp = state();
      if (sp.id && BY[sp.id]) { if (!sp.c) sp.c = newContract(BY[sp.id], lvNow(), sp.boost, false); if (save.sponsor !== sp.id) save.sponsor = sp.id; grantKit(BY[sp.id], false); return; }
      const old = save.sponsor; if (!old) return; const id = BY[old] ? old : LEGACY[old] || null;
      if (save.v12res) Object.keys(save.v12res).forEach(b => { if (save.v12res[b] === old) { if (!save.owned.includes(b)) save.owned.push(b); delete save.v12res[b]; } });
      if (!id) return; sign(id, 1, false, true); const s = BY[id]; note(s.brand + ' are now your sponsor. Your kit is in the shop and on your shirt.'); keep(); } catch (e) { try { console.warn('s4spons migrate', e); } catch (x) {} } }

  // the pack-opening: a sponsor's parcel lists what arrived, and Open runs the game's own card-pack animation for the pick inside
  function showParcel(s, items, picks) {
    if (heldParcel) { heldParcel.push([s, items, picks]); return; }   // the signing reveal is playing: the parcel opens right after it
    try { const old = document.getElementById('s4spParcel'); if (old) old.remove(); const d = document.createElement('div'); d.id = 's4spParcel'; d.className = 's4sp-parcel'; d.setAttribute('role', 'dialog'); d.setAttribute('aria-modal', 'true');
      d.style.setProperty('--sp1', s.shirt); d.style.setProperty('--sp2', s.trim);
      d.innerHTML = `<div class="bx"><i class="bd" aria-hidden="true">${esc(s.label)}</i><small>Parcel from</small><b>${esc(s.brand)}</b><p>${esc(s.m && picks ? s.h : s.o)}</p><ul>${items.map(x => `<li>${esc(x)}</li>`).join('')}${picks ? '<li>A card pick</li>' : ''}</ul><button type="button" class="ok" data-sp="open">${picks ? 'Open the parcel' : 'Great'}</button></div>`;
      document.body.appendChild(d); } catch (e) {} }

  /* ---------- doc 133 pass 2: comparison sheet -> contract confirm -> short signing reveal. Nothing is signed until 'Sign with <brand>' on the contract. ---------- */
  let signing = false, heldParcel = null;
  const closeSheet = () => { const d = document.getElementById('s4spSheet'); if (d) d.remove(); signing = false; };
  function openSheet(view, id) {
    try { const sp = state(), o = sp.offers; if (!o) { closeSheet(); return; } const lv = clampL((circ() || { circuit: { level: 0 } }).circuit.level);
      let d = document.getElementById('s4spSheet'); if (!d) { d = document.createElement('div'); d.id = 's4spSheet'; d.className = 's4sp-sheet'; d.setAttribute('role', 'dialog'); d.setAttribute('aria-modal', 'true'); document.body.appendChild(d); }
      signing = false; let h = '';
      if (view === 'contract') { const of = o.list.find(x => x.id === id), s = of && BY[of.id]; if (!s) { openSheet('list'); return; } const k = newContract(s, lv, of.boost, of.small, sp.hist.length), left = sp.id && sp.id !== s.id && sp.c && sp.c.m < MATCHES ? BY[sp.id] : null;
        d.style.setProperty('--sp1', s.shirt); d.style.setProperty('--sp2', s.trim);
        h = `<div class="bx"><div class="hd"><button type="button" class="bk" data-sp="sheet-back">Back</button><small>Contract</small></div>
          <div class="shirt" aria-hidden="true"><svg viewBox="0 0 120 100"><path d="M40 6l-30 14 10 24 12-5v55h56V39l12 5 10-24L80 6c-3 8-10 12-20 12S43 14 40 6z" fill="${s.shirt}" stroke="${s.trim}" stroke-width="3" stroke-linejoin="round"/></svg><span>${esc(s.label)}</span>${dt(s, '')}</div>
          <b class="nm">${esc(s.brand)}</b><div class="bdy"><dl><div><dt>Sponsor shirt</dt><dd>${esc(s.brand)} logo on your chest and flights</dd></div>
          <div><dt>Exclusive darts</dt><dd>${esc(s.darts)}. Yours to keep, never sold.</dd></div>
          <div><dt>${esc(LEANN[s.lean])}</dt><dd>${k.r.guar ? 'Guaranteed ' + money(Math.min(k.cap, k.r.guar * MATCHES)) + ' over ' + MATCHES + ' matches (' + money(k.r.guar) + ' a match). Wins and big scores add more, up to ' + money(k.cap) + ' in total.' : 'Nothing guaranteed. Each win pays ' + money(k.r.win) + ', and big scores pay extra, up to ' + money(k.cap) + ' over ' + MATCHES + ' matches.'}</dd></div>
          <div><dt>Bonus terms</dt><dd>${k.bn ? esc((t => t.charAt(0).toUpperCase() + t.slice(1))(bonusText(k.bn).replace('Bonus clause: ', ''))) + '. Prestige only, no cash.' : 'None this time.'}</dd></div>
          <div><dt>Objective</dt><dd>${esc(targetText(k.key, k.goal, lv))}. Hit it for a renewal gift. Miss two contracts in a row and they move on.</dd></div></dl>
</div>
          <div class="ft">${left ? `<p class="wr">Signing ends your ${esc(left.brand)} contract (match ${left.id ? Math.min(sp.c.m, MATCHES) : 0} of ${MATCHES}). You keep everything you earned.</p>` : ''}<button type="button" class="ok" data-sp="sign:${s.id}">Sign with ${esc(s.brand)}</button><button type="button" class="ln2" data-sp="sheet-back">Not this one</button></div></div>`; }
      else { h = `<div class="bx"><div class="hd"><small>${o.list.length} offers</small><button type="button" class="bk" data-sp="sheet-close">Close</button></div><b class="nm">Sponsor offers</b><p class="in">Pick one. You sign nothing until you read the contract.${sp.id ? ' Signing ends your current deal; you keep everything you earned.' : ''}</p>
          <div class="cmp">${o.list.map(x => { const s = BY[x.id]; if (!s) return ''; const k = newContract(s, lv, x.boost, x.small);
            return `<div class="of" style="--sp1:${s.shirt};--sp2:${s.trim}"><i class="bd${PIC(s) ? ' pic' : ''}">${dt(s, 't')}<span>${esc(s.label)}</span></i><div class="tx"><b>${esc(s.brand)}</b><small>${esc(LEANN[s.lean])}${x.small ? ' · smaller offer' : x.boost > 1 ? ' · better terms' : ''}</small><span>${esc(targetText(s.key, k.goal, lv))}</span><em>Up to ${money(k.cap)}</em></div><button type="button" data-sp="view:${s.id}">View Offer</button></div>`; }).join('')}</div>
          <button type="button" class="ln2" data-sp="later">Decline all offers</button></div>`; }
      d.innerHTML = h; d.tabIndex = -1; try { d.focus({ preventScroll: true }); } catch (e) {} } catch (e) { try { console.warn('s4spons sheet', e); } catch (x) {} } }
  // the reveal after Sign: the contract is committed on the tap, then the shirt and brand play for ~1.4 s (tap to skip) before the parcel opens
  function confirmSign(o) {
    const s = BY[o.id]; closeSheet(); signing = true; heldParcel = [];
    const done = () => { const r = document.getElementById('s4spReveal'); if (r) r.remove(); const q = heldParcel; heldParcel = null; signing = false; if (q && q.length) showParcel.apply(null, q[q.length - 1]); };
    const ok = sign(o.id, o.boost, o.small, false);
    if (!ok || !s) { done(); return; }
    const r = document.createElement('div'); r.id = 's4spReveal'; r.className = 's4sp-reveal'; r.setAttribute('role', 'status'); r.style.setProperty('--sp1', s.shirt); r.style.setProperty('--sp2', s.trim);
    r.innerHTML = `<div class="rv"><svg viewBox="0 0 120 100" aria-hidden="true"><path d="M40 6l-30 14 10 24 12-5v55h56V39l12 5 10-24L80 6c-3 8-10 12-20 12S43 14 40 6z" fill="${s.shirt}" stroke="${s.trim}" stroke-width="3" stroke-linejoin="round"/></svg><i>${esc(s.label)}</i></div><small>Signed</small><b>${esc(s.brand)}</b><p>${esc(s.o)}</p>`;
    document.body.appendChild(r); let fin = false; const end = () => { if (fin) return; fin = true; done(); }; r.addEventListener('click', end); setTimeout(end, 1500); }
  /* ---------- the phone card ---------- */
  const PIC = (x, z) => { try { return window.TOPS_PROPS ? TOPS_PROPS.url('darts', x.barrel, z) : ''; } catch (e) { return ''; } }, dt = (x, z) => { const u = PIC(x, z); return u ? `<span class="dt" style="background-image:url(${u})" aria-hidden="true"></span>` : ''; };   // the sponsor's own darts, photographed (tc/look/12props.js)
  function card() {
    const c = circ(), sp = save && save.sp; if (!c || !sp) return ''; const lv = clampL(c.circuit.level);
    const offerHtml = sp.offers ? `<button type="button" class="s4sp-row" data-sp="offers" aria-label="${sp.offers.list.length} sponsor offers, compare and pick one"><span class="chips" aria-hidden="true">${sp.offers.list.map(o => { const s = BY[o.id]; return s ? `<i class="${PIC(s) ? 'pic' : ''}" style="background-color:${s.shirt};color:${s.trim}">${dt(s, 't') || esc(s.brand.charAt(0))}</i>` : ''; }).join('')}</span><span class="tx"><b>${sp.offers.list.length} sponsor offer${sp.offers.list.length === 1 ? '' : 's'}</b><small>${sp.small ? 'A smaller offer' : sp.offers.list.map(o => BY[o.id] ? esc(BY[o.id].brand) : '').filter(Boolean).join(', ')}</small></span><span class="go" aria-hidden="true">View</span></button>` : '';
    const s = sp.id ? BY[sp.id] : null, k = sp.c;
    const mine = s && k ? `<div class="s4sp-h"><b>${esc(s.brand)}</b><small>${esc(LEANN[s.lean])} · match ${Math.min(k.m + 0, MATCHES)} of ${MATCHES}</small></div><div class="s4sp-me" style="--sp1:${s.shirt};--sp2:${s.trim}"><i class="bd${PIC(s) ? ' pic' : ''}">${dt(s, 't')}<span>${esc(s.label)}</span></i><div class="tx"><span class="tg">${esc(targetText(k.key, k.goal, k.lv))}</span><div class="bar"><i style="width:${Math.min(100, Math.round(progress(k) / Math.max(1, k.beat) * 100))}%"></i><u style="left:${Math.round(k.goal / Math.max(1, k.beat) * 100)}%"></u></div><small>${progress(k)} so far · hit ${k.goal}, beat ${k.beat} · earned ${money(k.earned)} of ${money(k.cap)}</small></div></div>` : '';
    if (!offerHtml && !mine) return ''; return `<section class="s4sp" aria-label="Sponsor">${offerHtml}${mine}</section>`; }
  const UI = window.TOPS_S3UI;
  if (UI && typeof UI.view === 'function') { const _v = UI.view; UI.view = function (t) { const h = _v.apply(this, arguments); if (t !== 'circuit' || typeof h !== 'string') return h; try { const cd = card(); if (!cd) return h; if (/<article class="s4p-hero"[\s\S]*?<\/article>/.test(h)) return h.replace(/(<article class="s4p-hero"[\s\S]*?<\/article>)/, (m) => m + cd);   /* doc 133: the next event sits right under career progress; the sponsor row follows it */
        return h.indexOf('class="s4p-seg"') > -1 ? h.replace('<div class="s4p-seg"', cd + '<div class="s4p-seg"') : h.replace(/(<div class="s4p[^>]*>)/, '$1' + cd); } catch (e) { return h; } }; }
  document.addEventListener('click', ev => { const b = ev.target && ev.target.closest && ev.target.closest('[data-sp]'); if (!b) return; const a = b.dataset.sp; ev.preventDefault();
    if (a === 'offers') openSheet('list');
    else if (a.startsWith('view:')) openSheet('contract', a.slice(5));
    else if (a === 'sheet-close') closeSheet();
    else if (a === 'sheet-back') openSheet('list');
    else if (a.startsWith('sign:')) { const o = save.sp && save.sp.offers && save.sp.offers.list.find(x => x.id === a.slice(5)); if (o && b.closest('#s4spSheet') && !signing) { signing = true; b.disabled = true; confirmSign(o); } }   // Sign only exists on the contract confirm: one tap on the phone card never commits
    else if (a === 'later' && b.closest('#s4spSheet') && !b.dataset.arm) { b.dataset.arm = '1'; b.textContent = 'Tap again to decline. They won’t come back'; }
    else if (a === 'later') { if (save.sp) { save.sp.offers = null; keep(); closeSheet(); try { TOPS_RB.render(); } catch (e) {} } }
    else if (a === 'open') { const d = document.getElementById('s4spParcel'); if (d) d.remove(); try { if (window.tcOpenPicks) setTimeout(() => window.tcOpenPicks(), 150); } catch (e) {} } }, true);

  // the old modal offer (promotion, the town's sponsor door): the phone carries offers now
  try { if (typeof offerSponsors === 'function') offerSponsors = function (done) { try { const c = circ(); if (c && !state().offers && !(state().c && state().c.m < 4)) makeOffers('door', false); } catch (e) {} if (done) done(); }; } catch (e) {}
  // the shop: sponsor darts you don't own aren't shown at all
  function hideLocked() { try { const own = new Set(save.owned || []); document.querySelectorAll('#shopList .opt').forEach(el => { const id = el.dataset.v12id; if (id && /^sp_/.test(id) && !own.has(id)) el.remove(); }); } catch (e) {} }
  try { if (typeof showShop === 'function') { const _ss = showShop; showShop = function () { const r = _ss.apply(this, arguments); hideLocked(); return r; }; } } catch (e) {}
  try { if (typeof showHub === 'function') { const _sh = showHub; showHub = function () { const r = _sh.apply(this, arguments); migrate(); return r; }; } } catch (e) {}
  let n = 0; const boot = setInterval(() => { if (circ() && T() && st()) { migrate(); clearInterval(boot); } else if (++n > 25) clearInterval(boot); }, 700);
  const kit = () => { const s = now(); return s ? { id: s.id, brand: s.brand, label: s.label, shirt: s.shirt, trim: s.trim, flight: s.flight, logo: markFor(s), brandKey: s.brandKey || null, real: !!s.real } : null; };
  Object.assign(root.TOPS_SPONSORS, { bonus: () => { const s = save.sp; return s && s.c && s.c.bn ? { text: bonusText(s.c.bn), done: !!s.c.bn.done } : null; }, wall: () => { const s = save.sp, x = s && s.id ? BY[s.id] : null; return wallGear(s ? cnt(s.bw) : 0, x ? x.brand : ''); }, kit, current: () => now(), state: () => save.sp || null, sign, makeOffers, migrate, onMatch, feed, card, endContract });
})();
