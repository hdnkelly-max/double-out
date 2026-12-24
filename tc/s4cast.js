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
    { id: 'tbenrobb', sex: 'm' }, { id: 'thaupai', sex: 'm' }, { id: 'tkayden', sex: 'm' }, { id: 'tjonny', sex: 'm' }, { id: 'thone', sex: 'm' },
    { id: 'tpita', sex: 'm' }, { id: 'tscott', sex: 'm' }, { id: 'tjosh', sex: 'm' }, { id: 'tcody', sex: 'm' }, { id: 'tkane', sex: 'm' },   // wave 2 (Director doc 35): the DPNZ rivals
    { id: 'taroha', sex: 'f' }, { id: 'tpriya', sex: 'f' }, { id: 'tshazza', sex: 'f' },
    { id: 'tblair', sex: 'f' }, { id: 'trangi', sex: 'f' }, { id: 'tfallon', sex: 'f' }, { id: 'tmaree', sex: 'f' }
  ];
  // people the story names (messages, pairs partners, the bar): one face each everywhere, the same one the cards use. Kept out of PIN so the per-tier spread is unchanged.
  const STORY = { 'JONNO': 'tkayden', 'DEANO MARSH': 'tdave', 'KEV MERCER': 'tbenrobb', 'ANIKA SHAH': 'tpriya', "TAMA 'STEADY' NGATA": 'ttama', 'TAMA NGATA': 'ttama', 'SHAZZA BELL': 'tshazza', "GAZ 'MOUTH' TUREI": 'tgaz', 'GAZ TUREI': 'tgaz' };
  const PIN = {'BIG MAL':'tbigmal','SHAZZA':'tshazza','DAVE HURRING':'tdave','PETE THE PLUMBER':'tpete','TAMA REWIRI':'ttama','KEV MARSH':'tjosh','LISA TANE':'taroha','SHANE BELL':'tkane','TUKINA WEKO':'ttane','LANCE ODGERS':'tpita','IAN MAKUCH':'tbenrobb','TERRY JOWETT':'tgraham','HAUPAI PUHA':'thaupai','BEN ROBB':'tbenrobb','KAYDEN MILNE':'tkayden','JONNY TATA':'tjonny','RAYMOND SMITH':'tpita','CRAIG CALDWELL':'tjosh','WARREN PARRY':'tcody','SIMON WHITLOCK':'tgraham','RICKY EVANS':'ttane','JOE CULLEN':'tcody','DIRK VAN DUIJVENBODE':'tdave','NATHAN ASPINALL':'tjonny','LUKE LITTLER':'tkayden','MICHAEL VAN GERWEN':'tmatt','GERWYN PRICE':'tcody','LUKE HUMPHRIES':'tjonny','GAZ TAPSELL':'tgaz','MERE HOHEPA':'tpriya','SIONE FIFITA':'thaupai','OLD TREV':'thone','PANIA WALTERS':'tfallon','BRETT NUKU':'tdave','CARL MADDOX':'tbigmal','NGAIRE POU':'tmaree','DION HARRIS':'tpete','TAINE KERR':'thaupai','LOGAN PRICE':'tjosh','MAIA TUHOE':'taroha','STU CRAWFORD':'tbigmal','JORDAN FALE':'tmatt','HONE RATA':'thone','BLAIR SIMMONS':'tblair','PITA LELEI':'tpita','SCOTT MABEY':'tscott','RANGI MEIHANA':'trangi','JOSH TEDDY':'tjosh','CODY HARWOOD':'tcody','KANE LISTER':'tkane','PAUL LIM':'tkane','LUCAS CAVANAGH':'tgaz','DAMON HETA':'ttama','KYLE ANDERSON':'tkayden','COREY CADBY':'tpete','KOHA KOKIRI':'ttane','RYAN SEARLE':'tscott','JOSH ROCK':'tmatt','ROSS SMITH':'tkane','DANNY NOPPERT':'tkayden','JONNY CLAYTON':'tbenrobb','MARTIN SCHINDLER':'tgaz','CHRIS DOBEY':'ttama','GABRIEL CLEMENS':'tgraham','PETER WRIGHT':'thone','GARY ANDERSON':'tscott','STEPHEN BUNTING':'tbenrobb','JACK SHEPPARD':'ttane','JAYMIE HILTON-JONES':'tbigmal','MARK CLEAVER':'tpete','DAVID BOWERS':'ttama','MIKE DAY':'tgraham','FRANK BUSH':'tmatt','DEAN REYLAND':'tdave','MAX DALLIMORE':'tdave','ANTHONY BENITEZ':'ttama','JORDAN BENNETT-DAVIES':'tjonny','NEVIN FILIMOEATU':'tkayden','CLINTON JULIES':'tbenrobb','CRAIG PULLEN':'tpita','JAMIE HAMILL':'tgraham','JOSH ROBERTS':'ttane','SAM NATHAN':'tjosh','NICK BROWN':'tpete','DANIEL HALES':'tscott','JOSH WALTERS':'thone','JOHN HURRING':'tmatt','DARREN DUMMIGAN':'tgaz','BRIAN CORBETT':'tkane','HAUNUI HIRA':'tcody','ALAN SKAYMAN':'thaupai','STU IRWIN':'tgaz','MONTE TUHUA':'tbigmal','FALLON SHERROCK':'tfallon','GORDON MATHERS':'tscott','TIM PUSEY':'tgaz','JOE COMITO':'thone','BRODY KLINGE':'tjonny','ANDREW GILDING':'thone','RYAN JOYCE':'thaupai','CAMERON MENZIES':'tjosh','DARYL GURNEY':'tpete','KRZYSZTOF RATAJSKI':'tpita','LUKE WOODHOUSE':'tbigmal','MICHAEL SMITH':'ttama','ROB CROSS':'tgaz','JAMES WADE':'tgraham','DAVE CHISNALL':'tdave','GIAN VAN VEEN':'thaupai','DIMITRI VAN DEN BERGH':'ttane','PHIL TAYLOR':'tgraham','RAYMOND VAN BARNEVELD':'tbigmal','MAREE COOPER':'tmaree'};
  const norm = n => String(n || '').toUpperCase().replace(/\s+/g, ' ').trim();
  const sexOf = id => { const m = MODELS.find(x => x.id === id); return m ? m.sex : null; };
  // the named opponents of each tier (AINAMES + EXTRA_NAMES; tier 3 lists the whole DPNZ ProTour field: 36 men on 18 men's models, so two per face is the best a tier can do): when the player's own model displaces a pin, the stand-in model avoids the others in the tier
  const CORE = [['BIG MAL', 'SHAZZA', 'DAVE HURRING', 'PETE THE PLUMBER', 'GAZ TAPSELL', 'MERE HOHEPA', 'SIONE FIFITA', 'OLD TREV'],
    ['TAMA REWIRI', 'KEV MARSH', 'LISA TANE', 'SHANE BELL', 'PANIA WALTERS', 'BRETT NUKU', 'CARL MADDOX', 'NGAIRE POU'],
    ['TUKINA WEKO', 'LANCE ODGERS', 'IAN MAKUCH', 'TERRY JOWETT', 'DION HARRIS', 'TAINE KERR', 'LOGAN PRICE', 'MAIA TUHOE', 'STU CRAWFORD', 'JORDAN FALE'],
    ['HAUPAI PUHA', 'BEN ROBB', 'KAYDEN MILNE', 'JONNY TATA', 'HONE RATA', 'BLAIR SIMMONS', 'PITA LELEI', 'SCOTT MABEY', 'RANGI MEIHANA', 'JOSH TEDDY', 'CODY HARWOOD', 'KANE LISTER', 'JACK SHEPPARD', 'JAYMIE HILTON-JONES', 'MARK CLEAVER', 'DAVID BOWERS', 'MIKE DAY', 'FRANK BUSH', 'DEAN REYLAND', 'MAX DALLIMORE', 'ANTHONY BENITEZ', 'JORDAN BENNETT-DAVIES', 'NEVIN FILIMOEATU', 'CLINTON JULIES', 'CRAIG PULLEN', 'JAMIE HAMILL', 'JOSH ROBERTS', 'SAM NATHAN', 'NICK BROWN', 'DANIEL HALES', 'JOSH WALTERS', 'JOHN HURRING', 'DARREN DUMMIGAN', 'BRIAN CORBETT', 'HAUNUI HIRA', 'ALAN SKAYMAN', 'STU IRWIN', 'MONTE TUHUA'],
    ['RAYMOND SMITH', 'CRAIG CALDWELL', 'WARREN PARRY', 'SIMON WHITLOCK', 'PAUL LIM', 'LUCAS CAVANAGH', 'DAMON HETA', 'KYLE ANDERSON', 'COREY CADBY', 'KOHA KOKIRI', 'GORDON MATHERS', 'TIM PUSEY', 'JOE COMITO', 'BRODY KLINGE'],
    ['RICKY EVANS', 'JOE CULLEN', 'DIRK VAN DUIJVENBODE', 'NATHAN ASPINALL', 'RYAN SEARLE', 'JOSH ROCK', 'ROSS SMITH', 'DANNY NOPPERT', 'JONNY CLAYTON', 'MARTIN SCHINDLER', 'CHRIS DOBEY', 'GABRIEL CLEMENS', 'ANDREW GILDING', 'RYAN JOYCE', 'CAMERON MENZIES', 'DARYL GURNEY', 'KRZYSZTOF RATAJSKI', 'LUKE WOODHOUSE'],
    ['LUKE LITTLER', 'MICHAEL VAN GERWEN', 'GERWYN PRICE', 'LUKE HUMPHRIES', 'PETER WRIGHT', 'GARY ANDERSON', 'STEPHEN BUNTING', 'MICHAEL SMITH', 'ROB CROSS', 'JAMES WADE', 'DAVE CHISNALL', 'GIAN VAN VEEN', 'DIMITRI VAN DEN BERGH', 'PAUL LIM']];
  // pure: the pinned model for a name, or null (caller keeps the old hash). me = the player's own model key.
  // When the pin is the player's own model, the name moves to another model of the same sex: first the ones no other name of its tier has, then the least used overall, then a name hash,
  // so two names displaced in one tier (tier 3 has two per face) land on different models and the spread stays even whichever of the six player models is picked.
  const hsh = str => { let h = 2166136261; for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; } return h; };
  const useOf = {}; Object.keys(PIN).forEach(n => { useOf[PIN[n]] = (useOf[PIN[n]] || 0) + 1; });
  function key(name, me) {
    const nm = norm(name).replace(/[\u2018\u2019]/g, "'"), k = PIN[nm] || STORY[nm]; if (!k) return null;
    if (k !== me) return k;
    const pool = MODELS.filter(x => x.sex === sexOf(k) && x.id !== me).map(x => x.id); if (!pool.length) return k;
    const tier = CORE.find(t => t.includes(nm)) || [nm], cnt = {};
    tier.forEach(n => { const q = PIN[n]; if (q && q !== me) cnt[q] = (cnt[q] || 0) + 1; });
    const moved = tier.filter(n => (PIN[n] || STORY[n]) === me).sort();   // every name of the tier that the player's model displaces, settled in a fixed order
    for (const d of moved) {
      const c = pool.map(id => [id, cnt[id] || 0, useOf[id] || 0, hsh(d + '|' + id)]).sort((a, b) => a[1] - b[1] || a[2] - b[2] || a[3] - b[3])[0][0];
      if (d === nm) return c; cnt[c] = (cnt[c] || 0) + 1; }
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
  const API = { on: () => ON, key, stand, alt, PIN, STORY, MODELS, norm };
  root.TOPS_CASTPIN = API;
  root.TOPS_CASTSTAND = (want, loaded, me) => ON ? stand(want, loaded, me) : null;
})(typeof window !== 'undefined' ? window : globalThis);
