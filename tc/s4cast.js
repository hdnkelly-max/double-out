/* S4 CAST PINS (backlog: roster consistency, Director doc 28). DEFAULT ON (cold-start fixes landed, rel9), kill switch ?faces=0 (sticks for the tab; the old name-hash mapping in trOppKey), ?faces=1 forces on.
   Presentation only: every opponent name has a pinned Tripo model, chosen by sex and spread so no tier shows the same face twice where the cast allows it.
   Ratings, fixtures, money and saves are not touched. Unknown names fall back to the old hash in trOppKey, so a name this table has never seen keeps its face.
   TO ADD A MODEL: add one line to MODELS (key + sex), add the key to TRK/TRH in game4.js, then change names in PIN to point at it.
   Friends (DAVID, LEE, GENE) are never in PIN: trOppKey returns their own models first. The player's own model is never an opponent:
   if a pin lands on it the next same-sex model fills the slot (stable per save, as the old rule).
   Also: TOPS_CASTSTAND picks an already-loaded SAME-SEX Tripo model (never the player's) to stand in while an opponent's own file loads; with none loaded the figure is held undrawn (fxHold) until the file lands. A pinned file that fails twice is replaced by alt(). */
(function (root) {
  'use strict';
  const DEFAULT_ON = true;    // <<< the one line a release flips; ?faces=1 / ?faces=0 override it for a tab
  const readFlag = () => { try { const q = new URLSearchParams(root.location.search).get('faces'); if (q === '1' || q === '0') { try { root.sessionStorage.setItem('tops_faces', q); } catch (e) {} return q === '1'; }
    const s = root.sessionStorage && root.sessionStorage.getItem('tops_faces'); if (s === '1' || s === '0') return s === '1'; } catch (e) {} return DEFAULT_ON; };
  const ON = readFlag();
  // non-player cast and friends-only models are listed apart: friends (tdavid, tlee, tgene) and hayden are never opponents
  const MODELS = [
    { id: 'tmatt', sex: 'm' }, { id: 'tgraham', sex: 'm' }, { id: 'ttane', sex: 'm' }, { id: 'tdave', sex: 'm' }, { id: 'tgaz', sex: 'm' },
    { id: 'ttama', sex: 'm' }, { id: 'tbigmal', sex: 'm' }, { id: 'tpete', sex: 'm' },
    { id: 'taroha', sex: 'f' }, { id: 'tpriya', sex: 'f' }, { id: 'tshazza', sex: 'f' }
  ];
  const PIN = {'BIG MAL':'tbigmal','SHAZZA':'tshazza','DAVE HURRING':'tdave','PETE THE PLUMBER':'tpete','TAMA REWIRI':'ttama','KEV MARSH':'tmatt','LISA TANE':'taroha','SHANE BELL':'tgraham','TUKINA WEKO':'ttane','LANCE ODGERS':'tgaz','IAN MAKUCH':'tmatt','TERRY JOWETT':'tgraham','HAUPAI PUHA':'ttane','BEN ROBB':'tdave','KAYDEN MILNE':'tgaz','JONNY TATA':'ttama','RAYMOND SMITH':'tbigmal','CRAIG CALDWELL':'tpete','WARREN PARRY':'tmatt','SIMON WHITLOCK':'tgraham','RICKY EVANS':'ttane','JOE CULLEN':'tdave','DIRK VAN DUIJVENBODE':'tgaz','NATHAN ASPINALL':'ttama','LUKE LITTLER':'tbigmal','MICHAEL VAN GERWEN':'tpete','GERWYN PRICE':'tmatt','LUKE HUMPHRIES':'tgraham','GAZ TAPSELL':'tgaz','MERE HOHEPA':'tpriya','SIONE FIFITA':'ttane','OLD TREV':'ttama','PANIA WALTERS':'tpriya','BRETT NUKU':'tdave','CARL MADDOX':'tbigmal','NGAIRE POU':'tshazza','DION HARRIS':'tpete','TAINE KERR':'tdave','LOGAN PRICE':'ttama','MAIA TUHOE':'taroha','STU CRAWFORD':'tbigmal','JORDAN FALE':'tmatt','HONE RATA':'tgraham','BLAIR SIMMONS':'tpete','PITA LELEI':'tmatt','SCOTT MABEY':'tbigmal','RANGI MEIHANA':'ttane','JOSH TEDDY':'tgaz','CODY HARWOOD':'tgraham','KANE LISTER':'ttane','PAUL LIM':'tdave','LUCAS CAVANAGH':'tgaz','DAMON HETA':'ttama','KYLE ANDERSON':'ttane','COREY CADBY':'tpete','KOHA KOKIRI':'tmatt','RYAN SEARLE':'tgraham','JOSH ROCK':'tbigmal','ROSS SMITH':'tpete','DANNY NOPPERT':'tmatt','JONNY CLAYTON':'tdave','MARTIN SCHINDLER':'tgaz','CHRIS DOBEY':'ttama','GABRIEL CLEMENS':'tgraham','PETER WRIGHT':'ttane','GARY ANDERSON':'tdave','STEPHEN BUNTING':'tgaz','JACK SHEPPARD':'ttama','JAYMIE HILTON-JONES':'tbigmal','MARK CLEAVER':'tpete','DAVID BOWERS':'tmatt','MIKE DAY':'tgraham','FRANK BUSH':'ttane','DEAN REYLAND':'tdave','MAX DALLIMORE':'tgaz','ANTHONY BENITEZ':'ttama','JORDAN BENNETT-DAVIES':'tbigmal','NEVIN FILIMOEATU':'tpete','CLINTON JULIES':'tmatt','CRAIG PULLEN':'tgraham','JAMIE HAMILL':'ttane','JOSH ROBERTS':'tdave','SAM NATHAN':'tgaz','NICK BROWN':'ttama','DANIEL HALES':'tbigmal','JOSH WALTERS':'tpete','JOHN HURRING':'tmatt','DARREN DUMMIGAN':'tgraham','BRIAN CORBETT':'ttane','HAUNUI HIRA':'tdave','ALAN SKAYMAN':'tgaz','STU IRWIN':'ttama','MONTE TUHUA':'tbigmal'};
  const norm = n => String(n || '').toUpperCase().replace(/\s+/g, ' ').trim();
  const sexOf = id => { const m = MODELS.find(x => x.id === id); return m ? m.sex : null; };
  // the named core opponents of each tier (AINAMES): when the player's own model displaces a pin, the stand-in model avoids the others in the tier
  const CORE = [['BIG MAL', 'SHAZZA', 'DAVE HURRING', 'PETE THE PLUMBER'], ['TAMA REWIRI', 'KEV MARSH', 'LISA TANE', 'SHANE BELL'], ['TUKINA WEKO', 'LANCE ODGERS', 'IAN MAKUCH', 'TERRY JOWETT'], ['HAUPAI PUHA', 'BEN ROBB', 'KAYDEN MILNE', 'JONNY TATA'],
    ['RAYMOND SMITH', 'CRAIG CALDWELL', 'WARREN PARRY', 'SIMON WHITLOCK'], ['RICKY EVANS', 'JOE CULLEN', 'DIRK VAN DUIJVENBODE', 'NATHAN ASPINALL'], ['LUKE LITTLER', 'MICHAEL VAN GERWEN', 'GERWYN PRICE', 'LUKE HUMPHRIES']];
  // pure: the pinned model for a name, or null (caller keeps the old hash). me = the player's own model key.
  function key(name, me) {
    const nm = norm(name), k = PIN[nm]; if (!k) return null;
    if (k !== me) return k;
    const pool = MODELS.filter(x => x.sex === sexOf(k)).map(x => x.id), i = pool.indexOf(k);
    const tier = CORE.find(t => t.includes(nm)), taken = new Set(tier ? tier.filter(n => n !== nm).map(n => { const q = PIN[n]; return q === me ? null : q; }) : []);
    // the others in the tier may be displaced too, so the first free model after the pin that is not the player's and not held by another core name of the tier
    for (let j = 1; j < pool.length; j++) { const c = pool[(i + j) % pool.length]; if (c !== me && !taken.has(c)) return c; }
    for (let j = 1; j < pool.length; j++) { const c = pool[(i + j) % pool.length]; if (c !== me) return c; }
    return k; }
  // pure: a loaded Tripo model of the SAME sex as the wanted one, never the player's own; null when there is none (the figure is then held undrawn until its file lands)
  function stand(want, loaded, me) {
    const sx = sexOf(want); if (!sx) return null;
    const ids = MODELS.filter(x => x.sex === sx && x.id !== me && x.id !== want && loaded(x.id)).map(x => x.id);
    return ids.length ? ids[0] : null; }
  // pure: the model that replaces a pinned one whose file failed: next same-sex model after it, not the player's and not failed
  function alt(k, me, failed) {
    const pool = MODELS.filter(x => x.sex === sexOf(k)).map(x => x.id), i = pool.indexOf(k);
    for (let j = 1; j < pool.length; j++) { const c = pool[(i + j) % pool.length]; if (c !== me && !(failed && failed(c))) return c; }
    return k; }
  const API = { on: () => ON, key, stand, alt, PIN, MODELS, norm };
  root.TOPS_CASTPIN = API;
  root.TOPS_CASTSTAND = (want, loaded, me) => ON ? stand(want, loaded, me) : null;
})(typeof window !== 'undefined' ? window : globalThis);
