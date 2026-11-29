/* TOPS Season 4 cards: Director's doc 105 expansion (Nos. 145-204, five sets of 12), wired by Career, INERT until the art lands.
   Runs straight after tc/data.js (same bundle) and before tc/core.js reads TC_DATA. Behind the S4 flag.
   A set (and its 12 cards) joins TC_DATA.SETS / CARDS (packs, the binder, completion counts) only when all 12 ids are in LANDED (their art is
   in assets/cards/art/<id>.webp and the s3/ redo layer), so no set is ever shown with holes and a pack can never roll a card without a picture. Until then nothing in the game changes (tests/s4-cards4.js checks byte-identical data).
   The content waits for the Producer's check of doc 105 (the art waits for it too); Director/Engine add ids to LANDED as each card's art
   lands. Lines kept from doc 105: fictional characters on vice cards, real pros on clean cards only, nothing explicit, no brands in the art.
   The Home Sweet Home set's reward is a house-hub item (the gold-framed set card, tc/homeitems.js 'wd_setcard'): the house grants it when
   the set is complete (TOPS_HOMEITEMS.grant), so the card set's own reward here is null. */
(function () {
  'use strict';
  const D = window.TC_DATA; if (!D || !window.TOPS_S4FLAG) return;
  const LANDED = new Set([]);   // card ids whose art has landed (Director / Engine add them here)
  const SETS4 = [
    { id: 's4dirt', name: 'The Dirt: TNBC Vol. II', reward: 'title_degenerate' },
    { id: 's4night', name: 'Big Night Out', reward: 'flight_tinnie' },
    { id: 's4home', name: 'Home Sweet Home', reward: null, house: 'wd_setcard' },
    { id: 's4town', name: 'Tūī Downs Locals', reward: 'flight_tui' },
    { id: 's4stage', name: 'Big Stage', reward: 'walk_bigstage' }
  ];
  // [id, no, name, set, rarity, cosmetic, flavour]
  const ROWS = [
    ['s4d_funnel', 145, 'The Funnel', 's4dirt', 'common', null, 'You don’t aim a funnel, mate. You fucking survive it.'],
    ['s4d_nosebeers', 146, 'Department of Nose Beers', 's4dirt', 'rare', null, 'Also answers to ‘Peruvian pre-workout’ and ‘Colombian Bam Bam’.'],
    ['s4d_boatbumps', 147, 'Boat Bumps', 's4dirt', 'uncommon', null, 'Boat bumps to the water, nap bumps to the couch.'],
    ['s4d_nostril', 148, 'The Drugs Nostril', 's4dirt', 'common', null, 'I’m right handed so didn’t make sense to do it up my dominant nozzi.'],
    ['s4d_pinger', 149, 'Pinger Night', 's4dirt', 'uncommon', null, 'Tried once, struck down. Banned for 2027, definitively.'],
    ['s4d_dragon', 150, 'Dragon Breath', 's4dirt', 'epic', 'title_seasoned', 'He blew. Like he was trying to season the dirt.'],
    ['s4d_kidstix', 151, 'Kidstix and Three Bags', 's4dirt', 'common', null, 'I’m just gonna get a Shimano Kidstix and three bags of coke, we on!!!'],
    ['s4d_wizard', 152, 'The Wizard Stick', 's4dirt', 'uncommon', null, '34 cans, night one. 38 is one Profish 400.'],
    ['s4d_diplomacy', 153, 'Diplomatic Relations', 's4dirt', 'common', null, 'Two dart holes in Chris’s windows. Gone unmentioned.'],
    ['s4d_spew', 154, 'The Tactical Spew', 's4dirt', 'common', null, 'Double, within an hour of arrival. Tradition.'],
    ['s4d_ward', 155, 'The Recovery Ward', 's4dirt', 'common', null, 'I think I’m one big infection.'],
    ['s4d_3am9', 156, 'The 3am Nine-Darter', 's4dirt', 'legendary', 'title_pending', 'A drug fuelled 3am 9 darter. Still pending.'],
    ['s4n_sesh', 157, 'The Big Sesh', 's4night', 'common', null], ['s4n_kebab', 158, '3am Kebab', 's4night', 'common', null], ['s4n_durry', 159, 'Durry Break', 's4night', 'common', null],
    ['s4n_rent', 160, 'Lost the Rent', 's4night', 'common', null], ['s4n_multi', 161, 'The Multi', 's4night', 'common', null], ['s4n_shame', 162, 'Walk of Shame', 's4night', 'common', null],
    ['s4n_tinnie', 163, 'Tinnie House', 's4night', 'uncommon', null], ['s4n_pingpong', 164, 'Ping Pong Pete', 's4night', 'uncommon', null], ['s4n_bong', 165, 'Beer Bong Legend', 's4night', 'uncommon', null],
    ['s4n_green', 166, 'Green Room', 's4night', 'rare', 'title_halfmast'], ['s4n_queue', 167, 'The Bathroom Queue', 's4night', 'epic', 'title_nextinline'], ['s4n_lockin', 168, 'The Lock-In', 's4night', 'legendary', 'title_afterhours'],
    ['s4h_shack', 169, 'The Shack', 's4home', 'common', null], ['s4h_bucket', 170, 'Drip Bucket', 's4home', 'common', null], ['s4h_cashjob', 171, 'Cash Job', 's4home', 'common', null],
    ['s4h_coat', 172, 'Fresh Coat', 's4home', 'common', null], ['s4h_wall', 173, 'The Card Wall', 's4home', 'common', null], ['s4h_council', 174, 'Council Inspector', 's4home', 'common', null],
    ['s4h_boardup', 175, 'First Board Up', 's4home', 'uncommon', null], ['s4h_blowout', 176, 'Reno Blowout', 's4home', 'uncommon', null], ['s4h_shelf', 177, 'The Trophy Shelf', 's4home', 'uncommon', null],
    ['s4h_warming', 178, 'Housewarming', 's4home', 'rare', null], ['s4h_mancave', 179, 'The Man Cave', 's4home', 'epic', 'title_mancave'], ['s4h_mansion', 180, 'The Mansion', 's4home', 'legendary', 'title_manor'],
    ['s4t_dave', 181, 'Dairy Dave', 's4town', 'common', null], ['s4t_gail', 182, 'Golden Fry Gail', 's4town', 'common', null], ['s4t_pat', 183, 'Postie Pat', 's4town', 'common', null],
    ['s4t_gossip', 184, 'Town Gossip', 's4town', 'common', null], ['s4t_utedog', 185, 'The Ute Dog', 's4town', 'common', null], ['s4t_prop', 186, 'Prop Forward', 's4town', 'common', null],
    ['s4t_mack', 187, 'Mack the Publican', 's4town', 'uncommon', null], ['s4t_barry', 188, 'Barry the Bookie', 's4town', 'uncommon', null], ['s4t_moonbeam', 189, 'Moonbeam', 's4town', 'uncommon', null],
    ['s4t_mayor', 190, 'The Mayor', 's4town', 'rare', null], ['s4t_hero', 191, 'The Local Hero', 's4town', 'epic', 'title_localhero'], ['s4t_tui', 192, 'The Tūī', 's4town', 'legendary', 'title_tuilegend'],
    ['s4b_walkon', 193, 'The Walk-On', 's4stage', 'common', null], ['s4b_fancy', 194, 'Fancy Dress Row', 's4stage', 'common', null], ['s4b_pyro', 195, 'Pyro', 's4stage', 'common', null],
    ['s4b_kauri', 196, 'The Kauri Cup', 's4stage', 'common', null], ['s4b_gameshot', 197, 'Game Shot', 's4stage', 'common', null], ['s4b_scorebug', 198, 'The Score Bug', 's4stage', 'common', null],
    ['s4b_mc', 199, 'The MC', 's4stage', 'uncommon', null], ['s4b_clayton', 200, 'Jonny Clayton', 's4stage', 'uncommon', null], ['s4b_aspinall', 201, 'Nathan Aspinall', 's4stage', 'uncommon', null],
    ['s4b_twohand', 202, 'Two-Hand Lift', 's4stage', 'rare', null], ['s4b_heta', 203, 'Damon Heta', 's4stage', 'epic', 'title_heat'], ['s4b_sid', 204, 'The Sid', 's4stage', 'legendary', 'cel_goldlift']
  ];
  const COS4 = {
    title_seasoned: { slot: 'title', n: 'Seasoned the Dirt', kind: 'title' }, title_pending: { slot: 'title', n: 'Still Pending', kind: 'title' },
    title_degenerate: { slot: 'title', n: 'Te Ngaere Degenerate', kind: 'title' }, title_halfmast: { slot: 'title', n: 'Half-Mast', kind: 'title' },
    title_nextinline: { slot: 'title', n: 'Next in Line', kind: 'title' }, title_afterhours: { slot: 'title', n: 'After Hours', kind: 'title' },
    title_mancave: { slot: 'title', n: 'Man Cave', kind: 'title' }, title_manor: { slot: 'title', n: 'Lord of the Manor', kind: 'title' },
    title_localhero: { slot: 'title', n: 'Local Hero', kind: 'title' }, title_tuilegend: { slot: 'title', n: 'Tūī Downs Legend', kind: 'title' },
    title_heat: { slot: 'title', n: 'The Heat', kind: 'title' },
    flight_tinnie: { slot: 'flight', n: 'Tinnie foil flights', kind: 'kit', flight: '#B9BEC4' }, flight_tui: { slot: 'flight', n: 'Tūī flights', kind: 'kit', flight: '#1E3A4C' },
    cel_goldlift: { slot: 'win', n: 'Gold confetti lift', kind: 'cel' }, walk_bigstage: { slot: 'walkon', n: 'Big Stage walk-on', kind: 'cel' }
  };
  const A = 'assets/cards/art/';
  const cards = ROWS.map(([id, no, name, set, rarity, cos, flavour]) => ({ id, no, name, set, setName: SETS4.find(s => s.id === set).name, rarity, cosmetic: cos, exclusive: false, art: A + id + '.webp', flavour: flavour || null, s4: true }));
  // only what has landed: whole sets, each card with its picture
  const fullSets = SETS4.filter(s => cards.filter(c => c.set === s.id).every(c => LANDED.has(c.id)));
  const landed = cards.filter(c => fullSets.some(s => s.id === c.set));   // a set goes live whole (the binder never shows a set with holes)
  landed.forEach(c => { if (!D.CARDS.some(x => x.id === c.id || x.no === c.no)) D.CARDS.push(c); });
  fullSets.forEach(s => { if (!D.SETS.some(x => x.id === s.id)) D.SETS.push(Object.assign({}, s)); });
  // the cosmetics are added only with a landed card or set that gives them (an unused cosmetic changes nothing, but keep the data as today)
  const need = new Set(landed.map(c => c.cosmetic).filter(Boolean).concat(fullSets.map(s => s.reward).filter(Boolean)));
  need.forEach(k => { if (!D.COS[k]) D.COS[k] = COS4[k]; });
  window.TC_CARDS4 = Object.freeze({ SETS: SETS4, CARDS: cards, COS: COS4, landed: () => [...LANDED], live: () => landed.map(c => c.id), sets: () => fullSets.map(s => s.id) });
})();
