# Every screen a player can meet (look-rest, 24 Dec 2026)
One line per surface. **New look** is the state on the branch named in Owner: `yes` = redrawn in the one style and seen in a still, `part` = on the tokens but not finished, `no` = still old. Updated 24 Dec, 20:40 NZ, for the wiring phase. Stills: `tools/look/rest.js` (part/still) unless another rig is named.
Owners: title, home, ui, hud, feel, light, venues, board, chars, cast, moments, props, career, online, audio, studio (walk-on and flights), cards, season, **rest** (this branch).

## 1. Getting in
| Surface | Where | Owner | New look |
|---|---|---|---|
| Page loader (percent bar, tips) | tc/s4boot.html, head3.html #loading | title | see title |
| "Getting your player ready" card between matches | game4.js #mgLoad | rest | part: wired, no still yet |
| Loader help in Messenger and other in-app browsers | v16.js #ldIab | rest | no: plain old sheet |
| No 3D on this phone | body4 #noGL | rest | part: wired, no still yet |
| Sign in | body4 #login, tc/s4set1 | title | see title |
| Title | body4 #title, tc/s4set1 | title | see title |
| Season welcome (returning player, once) | rb/s3 #s3Wel, tc/s4set4 | season | see season |
| "New look, same you" card (once per account) | rb/s3 #s3V3New | rest | gone when look-season is in (its opening replaces it) |
| First night back (last season's plaque) | rb/s4living .s4l-first | rest | gone when look-season is in; dressed until then |
| Season rollover, two careers found, guest career kept | tc/rollover #s4hold, conflict sheet | rest | part: wired, no still yet |
| Season paused notice | tc/launch #s4Maint | rest | part: wired, no still yet |
| Bring back a previous career, start again confirm | v15 #carSheet | rest | part: wired, no still yet |
| Resume a match that was cut off | game4 #sgResume, #sgNote | rest | part: wired, no still yet |
| Credits | body4 #credits | rest | part: wired, no still yet |
| Privacy, terms (plain pages on the site root) | main: privacy.html, terms.html | rest | no (not in src) |

## 2. First run
| Surface | Where | Owner | New look |
|---|---|---|---|
| Choose your player | tc/s4cr2, tc/s4set2 #creator | rest | part: Hayden and Aroha have their own shelf picture; Matt, Graham, Tāne and Priya stand on the plinth as a live bust until pick_<key> or their cast stills exist |
| Your name (field on the stage) | tc/s4set2 #cName | rest | yes |
| Step chip (1 of 3) and Jonno note | tc/s4first .s4fr-tk .s4fr-jon | rest | part: wired, no still yet |
| Jonno's messages | game4 showMsg #msg, tc/s4ftp | rest | part: his face is the live render until tgraham has a cast still |
| Throwing lesson, six darts | game4 #lesson | rest | part: one line at a time now; the board and dock behind it are hud and board |
| Lesson done | game4 lessonFinish | rest | yes |
| First throw coaching over the board (aim, pull, let go) | tc/s4first #s4Ft, tc/s4tips, tc/s4ring | hud (position), rest (look) | no: hud |
| First result, first cards note | tc/s4first #s4Rw | moments | see moments |
| Tap timing check | game4 #calib | rest | part: wired, no still yet |

## 3. Home and what appears over it
| Surface | Where | Owner | New look |
|---|---|---|---|
| Home rooms, room list, hotspots, inside and outside | tc/s4house, s4homecz, s4homeslots, s4outside | home | see home |
| Card Room | tc/s4cardroom | home | see home |
| Buy, renovate, repair sheets | tc/s4homeslots .s4hs-sh | home | see home |
| House bought payoff | tc/s4housewow | home | see home |
| Goal line and Calendar sheet | tc/s4objhub .s4oc | rest | yes (ui 28calendar) |
| "One of the boys is round" (six moments) | tc/s4cheeky #s4Hm | rest | yes (420 px previews, finals to render) |
| Someone is moving you up: choose Lodge or Penthouse | tc/s4house moveOffer | rest | yes |
| Spend more than half your bank? | tc/s4house sheet | rest | part: wired, no still yet |
| Reset my house confirm | tc/s4house .s4rs-cf | rest | yes |
| Keep your career safe card and pill | tc/s4keep #s4Keep #s4KeepPill | rest | yes |
| Cards are here (after three matches) | tc/core welcome, tc/s4first | rest | part: words fixed, card backs are cards |
| Phone lock screen and message list | tc/s4house .s4ph | rest | part: list is home, open message is new |
| Toasts: home, saved, sponsor note, achievement | .s4hh-toast .s4sp-note #achToasts #s4Toasts | rest (menus), hud (match) | part: moved to the bottom, no still yet |
| Menu sheet and settings switches | rb #rbMenuSheet, tc/s4set1 | ui | see ui |

## 4. Circuit and career
| Surface | Where | Owner | New look |
|---|---|---|---|
| Circuit: this week, results, leaderboards | tc/s4phone | ui | see ui |
| Level ladder, city posters, season map | tc/s4phone goal | career | see career |
| Palace season screen | rb/s4palace | career | see career |
| Rivals | rb/s4living rivals | rest | yes (rivals without a cast still show the live render) |
| A rival's profile | rb/s4living profile | rest | yes |
| The Back Page and a story | rb/s4living gazette, story | rest | yes (black and white press photo is wired, no still yet) |
| Hall of Fame, a season, a plaque | rb/s4living hof, plaque | rest | yes |
| Hall of Fame loading, failed, empty | rb/s4living | rest | part: wired, no still yet |
| No rivals yet, no paper yet | rb/s4living | rest | part: wired, no still yet |
| Pairs night: pick your partner | tc/s4pick .s4pk | rest | part: wired, no still yet |
| Sponsor offers | tc/s4spons sheet list | rest | part: wired, no still yet |
| Contract | tc/s4spons contract | rest | part: wired, no still yet |
| Signed | tc/s4spons reveal | rest | part: wired, no still yet |
| Sponsor's parcel | tc/s4spons parcel | rest | part: wired, no still yet |
| Sponsor row on the Circuit | tc/s4spons card | ui | see ui |
| Match bets, slip, settled, shut | tc/s4house tabSheet, tc/tab | rest | part: wired, no still yet |
| Money match offer | tc/s4set5 #s4mm | rest | yes |
| Exhibition poster | tc/core poster, tc/s4set5 | rest | yes |
| Moved up, moved down card | rb/s3 promo, tc/s4set5, tc/s4promo | rest | part: sunburst and coin removed, room plate still old until venues merges |
| Best leg record strip | rb/s3 #s3Rec | rest | no |
| Skip weeks sheet | rb/s4hub skip | rest | no |
| Practice drills list | rb/rb practice, rb/s4hub | rest | yes (all four pictures now in) |
| Doubles drill picker | game4 d9BriefHtml | rest | yes |
| Drill result | game4 drill result | rest | no: result screen is moments |
| Mates leaderboard (old hub board) | game4 renderBoard | rest | no: only reachable from the old hub |

## 5. You
| Surface | Where | Owner | New look |
|---|---|---|---|
| Locker: loadout, stats, cards, trophies | rb/rb locker | ui | see ui |
| Edit look (from the Locker) | #creator editing | rest | part: wired, no still yet |
| Wardrobe slots: shirt, flights, walk-on, celebration, title | tc/core loadout, pickSlot | rest | no: changing room is built but off until the hats and glasses are photographed (window.TOPS_WARDROBE_ON) |
| Walk-on song picker | tc/walkon | studio | see studio |
| Flight studio | (new) | studio | see studio |
| Binder, card viewer, trades | tc/core binder, trades | cards | see cards |
| Trophy cabinet 3D | tc/cab3d | props | see props |
| Achievement tiers | tc/s4set2 tiers | rest | part: wired, no still yet |
| Skill pick, trait pick (old perk screen) | v09 showStatScreen, tc/s4form | moments | see moments |
| Personal bests, trophy detail sheets | tc/s4xphist, tc/s4trophyown | ui | see ui |

## 6. The match
| Surface | Where | Owner | New look |
|---|---|---|---|
| Match loading card, intro, v a rival line | tc/s4set4 #s4Ld, tc/s4intro | hud | see hud |
| Walk-on | tc/walkon, tc/bigstage | studio | see studio |
| Score, aim, pull pad, checkout, bust, decider, menu | tc/s4bug and others | hud | see hud |
| 180, big checkout, match won, title won | tc/s4max, s4payoff, s4 | moments | see moments |
| Format boards: pairs, sets, groups, league, Killer, Cricket | tc/boards, s4boards | hud | see hud |
| Result, level up, packs, cash, new best, rival beaten | tc/s4set2, s4lvup, s4rip, s4cash | moments | see moments |
| Quit the match confirm | v13, game4 quitMatch | rest | part: wired, no still yet |

## 7. The Run
| Surface | Where | Owner | New look |
|---|---|---|---|
| Jonno explains, fresh or daily | game4 startRun #msg | rest | part: wired, no still yet |
| Draft a card (opening, won, lost) | game4 showPerkPick #perk | rest | part: wired, overlaps look-online2 (run_*); online owns it once merged |
| Pick your route, the boss | game4 showRunRoute | rest | part: as above |
| Run hub: lives, hand, next | rb tonight for a run, #hxRun | rest | part: as above |
| Run over | result screen, run block | moments | see moments |

## 8. Mates and online
| Surface | Where | Owner | New look |
|---|---|---|---|
| Play online, room, lobby, rules, records | body4 #friends | online | see online |
| Your name first | game4 #nameGate | rest | part: wired, no still yet |
| Pick your walk-on before the bull | v09 #walkAsk | online | see online |
| Cup night bracket | v10 #cupBox | online | see online |
| Pub rules, side bets, ability cards, sips | game4 #betRound #betReveal, v09 #rulesOv | online | see online |
| Quick chat | game4 #chatPanel | online | see online |

## 9. When something is wrong
| Surface | Where | Owner | New look |
|---|---|---|---|
| Offline, saved on this phone, back online | tc/s4offline #s4off | rest | part: wired, no still yet |
| Update ready, update pill | v09 #verGate #vgPill | rest | part: wired, no still yet |
| Page opened with no connection | (missing) offline page | rest | part: offline.html is drawn but nothing serves it. look-perf's service worker (tools/split/sw.js) keeps the game itself for no signal; it needs one fallback line, and release.yml has to copy both files |
| Save paused, save conflict | tc/rollover | rest | part: wired, no still yet |
| Broken picture or model (stand-in) | tc/s4fallback | chars | see chars |

## 10. Outside the game
| Surface | Where | Owner | New look |
|---|---|---|---|
| App icon, home-screen name, splash colour | icon-*.png, manifest | rest | yes |
| Favicon | head3.html | rest | yes |
| Link picture in Messenger | (missing) og:image | rest | yes |
| Invite text | game4, tc/s4friend | online | see online |
| Emails | none sent by the game (Google sign-in only) | n/a | n/a |

## Old art still reachable
Found by reading every picture path in the built game with this branch and look-all in it, and by the still audits (`audit_*.txt`). Ordered by how often a player meets it. This list drives the last round.
**A = seen every session, B = most weeks, C = rarely.** "Ready" says whether a replacement already exists on somebody's branch.

| | Screen where the old picture shows | Old files | Owner | Ready |
|---|---|---|---|---|
| A | Match: room behind the player and the walk to the oche | s3/plates/*_oche, *_walk, plates/mb/* | venues, light | yes, look-venues-a/b/c-wip |
| A | Match: rival figures without a cast still, sleeves, hands | live GLB renders | chars, cast | 10 of 29 done; look-cast3-wip queued |
| A | Title and sign-in | s3/town/art/title/title_tunnel.webp, img/splash.jpg, img/menu_0 to 3.jpg, assets/rb/t_arena, t_hero | title | yes, look-title-wip |
| A | Home rooms, inside and outside | s4/home/stages/*, s3/town/art/home/** (about 250 files) | home | part, look-home-wip |
| A | Circuit header, event cards, ladder strips, promotion, paper photos | s3/assets/rb/venue_t0 to t6.jpg, tn_t*.jpg | ui, career, rest | yes, venue cards from look-venues-*; my screens switch by themselves when `s4/look/venues/<key>_card.webp` lands |
| A | Level up and result | assets/rb/w_win_t*, result_win, result_loss, w_rw_cash, w_rw_shirt, assets/ui/bg_pub, bg_club, bg_stage | moments | part, look-moments-wip |
| B | Binder, packs, card viewer: block people, old frames and back | assets/cards/art/* (186), frame_*, back, foil, glitter | cards | part, look-cards-*-wip |
| B | Big Stage crowd and MC | s3/s4stage/art/crowd_*, mc, walkway_palace, stage_palace | studio, venues | part |
| B | Shop and Locker room behind the goods | s3/assets/rb/lk_plate, lk_m, lk_f, shirt.jpg | ui | no |
| B | Choose your player row and shelf: four players | s3/assets/ui/pl_tmatt, pl_tgraham, pl_ttane, pl_tpriya | rest, cast | needs their stills |
| A | Title: the three tiles (Play a mate, The Run, Practice) | assets/ui/th_practice.webp, venue_t0, venue_t2 | title | yes, look-title-wip |
| C | Practice cards on the old hub | assets/ui/ic_star, ic_chalk, ic_trophy, ic_barrel | rest | yes, the new practice page is wired |
| B | Town map | s3/town/art/town_*.webp, home_props.webp | home | no |
| C | Online side bets | img/bets/hot, steady, tight.jpg | online | no |
| C | Online ability cards and quick chat (emoji too) | assets/ui/card_*.webp; TAUNTS and pub cards in game4.js, `Rules`, `Cup night`, `Ant Killer`, `Chat` buttons | online | part |
| C | Money match and exhibition tiles on the old hub | assets/rb/backroom.jpg, assets/ui/th_backroom, th_local, assets/cards/exh_poster.webp | rest | yes, wired in the new pop-ups |
| C | Hall of Fame and tiers badges | assets/ui/bd_*.webp, ic_lock | rest | yes, medals drawn in CSS; struck ones to render |
| C | House moments without a photograph | assets/s4/cheeky/hm_sugar, hm_telly | rest | yes, wired |
| C | Coach, board and case upgrades | assets/ui/ic_gear_* | props, ui | yes, look-props |
| C | Cards tile and cabinet tile on the old hub | assets/cards/hub_cabinet.webp | cards | no |
| C | Creator heads from Season 2 | assets/creator/head_*, full_*, head_v3_* | rest | in no still; only the old Season 3 face picker in rb/s3.js names them. Check that picker is unreachable before deleting |
| C | Rare 3D crowd card, chalk board noise | assets/crowd.webp, assets/venue/dbr_*, pub_*, club_* | venues | goes with the plates |

**Delete once `?look=0` is retired (mine, all replaced):** assets/ui/bd_*, ic_star, ic_chalk, ic_trophy, ic_barrel, assets/rb/backroom.jpg, assets/cards/exh_poster.webp, assets/s4/cheeky/*. They stay for now because the off switch still draws them.

**Emoji on screen in the new look:** none on the screens in the stills except the online ones above.

## What still needs a picture (rest)
1. `pick_tmatt`, `pick_tgraham`, `pick_ttane`, `pick_tpriya`, and finals of `pick_hayden`, `pick_taroha`, `pick_empty` at 1170 wide. Everything in s4/look/rest is a 300 to 420 px preview.
2. Finals: six moments, bar, wall, vs, three frames, four drills, pen, parcel, closed.
3. Struck medals (4), and the wearables on each player (9 players, 6 items), which switch the changing room on.
The jobs are ready: `rest_sets.py` and `rest_wear.py`, with the critic's art notes already in the code.
