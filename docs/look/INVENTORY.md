# Every screen a player can meet (look-rest, 24 Dec 2026)
One line per surface. **New look** is the state on the branch named in Owner: `yes` = redrawn in the one style and seen in a still, `part` = on the tokens but not finished, `no` = still old. Updated 24 Dec, 20:40 NZ, for the wiring phase. Stills: `tools/look/rest.js` (part/still) unless another rig is named.
Owners: title, home, ui, hud, feel, light, venues, board, chars, cast, moments, props, career, online, audio, studio (walk-on and flights), cards, season, **rest** (this branch).

## 1. Getting in
| Surface | Where | Owner | New look |
|---|---|---|---|
| Page loader (percent bar, tips) | tc/s4boot.html, head3.html #loading | title | see title |
| "Getting your player ready" card between matches | game4.js #mgLoad | rest | part: wired, no still yet |
| Loader help in Messenger and other in-app browsers | v16.js #ldIab | rest | no: plain old sheet |
| No 3D on this phone | body4 #noGL | rest | part: seen, fault fixed, fix not in a still |
| Sign in | body4 #login, tc/s4set1 | title | see title |
| Title | body4 #title, tc/s4set1 | title | see title |
| Season welcome (returning player, once) | rb/s3 #s3Wel, tc/s4set4 | season | see season |
| "New look, same you" card (once per account) | rb/s3 #s3V3New | rest | gone when look-season is in (its opening replaces it) |
| First night back (last season's plaque) | rb/s4living .s4l-first | rest | gone when look-season is in; dressed until then |
| Season rollover, two careers found, guest career kept | tc/rollover #s4hold, conflict sheet | rest | part: wired, no still yet |
| Season paused notice | tc/launch #s4Maint | rest | yes |
| Bring back a previous career, start again confirm | v15 #carSheet | rest | part: seen, fault fixed, fix not in a still |
| Resume a match that was cut off | game4 #sgResume, #sgNote | rest | yes |
| Credits | body4 #credits | rest | part: seen, fault fixed, fix not in a still |
| Privacy, terms (plain pages on the site root) | main: privacy.html, terms.html | rest | no (not in src) |

## 2. First run
| Surface | Where | Owner | New look |
|---|---|---|---|
| Choose your player | tc/s4cr2, tc/s4set2 #creator | rest | yes: all six stand on the plinth. Hayden and Aroha have their own shelf picture, the other four are their cast stills on the empty shelf (640 px previews) |
| Your name (field on the stage) | tc/s4set2 #cName | rest | yes |
| Step chip (1 of 3) and Jonno note | tc/s4first .s4fr-tk .s4fr-jon | rest | part: wired, no still yet |
| Jonno's messages | game4 showMsg #msg, tc/s4ftp | rest | yes: one face per person (Jonno, Deano, Kev, Anika, the three partners), same as the cards |
| Throwing lesson, six darts | game4 #lesson | rest | part: one line at a time now; the board and dock behind it are hud and board |
| Lesson done | game4 lessonFinish | rest | yes |
| First throw coaching over the board (aim, pull, let go) | tc/s4first #s4Ft, tc/s4tips, tc/s4ring | hud (position), rest (look) | no: hud |
| First result, first cards note | tc/s4first #s4Rw | moments | see moments |
| Tap timing check | game4 #calib | rest | yes |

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
| Rivals | rb/s4living rivals | rest | yes |
| A rival's profile | rb/s4living profile | rest | yes |
| The Back Page and a story | rb/s4living gazette, story | rest | yes |
| Hall of Fame, a season, a plaque | rb/s4living hof, plaque | rest | yes |
| Hall of Fame loading, failed, empty | rb/s4living | rest | part: wired, no still yet |
| No rivals yet, no paper yet | rb/s4living | rest | part: wired, no still yet |
| Pairs night: pick your partner | tc/s4pick .s4pk | rest | yes |
| Sponsor offers | tc/s4spons sheet list | rest | yes |
| Contract | tc/s4spons contract | rest | yes |
| Signed | tc/s4spons reveal | rest | yes |
| Sponsor's parcel | tc/s4spons parcel | rest | part: seen, fault fixed, fix not in a still |
| Sponsor row on the Circuit | tc/s4spons card | ui | see ui |
| Match bets, slip, settled, shut | tc/s4house tabSheet, tc/tab | rest | yes |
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
| Your name first | game4 #nameGate | rest | part: seen, fault fixed, fix not in a still |
| Pick your walk-on before the bull | v09 #walkAsk | online | see online |
| Cup night bracket | v10 #cupBox | online | see online |
| Pub rules, side bets, ability cards, sips | game4 #betRound #betReveal, v09 #rulesOv | online | see online |
| Quick chat | game4 #chatPanel | online | see online |

## 9. When something is wrong
| Surface | Where | Owner | New look |
|---|---|---|---|
| Offline, saved on this phone, back online | tc/s4offline #s4off | rest | part: styled, but the notice did not show in its still |
| Update ready, update pill | v09 #verGate #vgPill | rest | part: seen, fault fixed, fix not in a still |
| Page opened with no connection | (missing) offline page | rest | part: tools/split/sw.js serves it; shows on the site once release.yml publishes sw.js and offline.html |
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

**25 Dec, on look-all d5e99394:** rooms, title and tiles, home, result pages, cards, props and all 29 people are in. What was left is closed by `tc/look/79zold.js`: any menu, sheet or card that still names an old picture gets the new one of the same thing before it is painted.

| Old picture | What shows now |
|---|---|
| s3/plates/*_walk, *_oche; assets/rb/venue_t*, tn_t*, w_win_t*, result_win, result_loss; img/v*; assets/ui/bg_*, th_local | the same room from s4/look/venues |
| assets/ui/th_practice, th_backroom, assets/rb/backroom | the title's tile pictures |
| img/menu*, splash, title_tunnel, assets/rb/t_arena, t_hero | the title's Kauri Arms or Great Hall |
| assets/ui/ic_gear_* | s4/look/props/gear |
| assets/s4/cheeky/hm_* | the six house moments |
| assets/ui/bd_*, ic_lock | medals, black when locked |
| assets/cards/exh_poster | the Palace card |

Still old, with no new picture to swap in: online side bets (img/bets/*, owner online), Big Stage crowd cut-outs and MC (s3/s4stage, owner studio), the town map (s3/town/art/town_*, owner home), foil and glitter textures on cards (kept on purpose), the locker back plate (s3/assets/rb/lk_plate, looks right, kept). The Season 3 face picker and its heads (assets/creator/*) can only be reached with `?tripo=0`.

**Delete once `?look=0` is retired (mine, all replaced):** assets/ui/bd_*, ic_star, ic_chalk, ic_trophy, ic_barrel, assets/rb/backroom.jpg, assets/cards/exh_poster.webp, assets/s4/cheeky/*. They stay for now because the off switch still draws them.

**Emoji on screen in the new look:** none on the screens in the stills except the online ones above.

## What still needs a picture (rest)
1. `pick_tmatt`, `pick_tgraham`, `pick_ttane`, `pick_tpriya`, and finals of `pick_hayden`, `pick_taroha`, `pick_empty` at 1170 wide. Everything in s4/look/rest is a 300 to 420 px preview.
2. Finals: six moments, bar, wall, vs, three frames, four drills, pen, parcel, closed.
3. Struck medals (4), and the wearables on each player (9 players, 6 items), which switch the changing room on.
The jobs are ready: `rest_sets.py` and `rest_wear.py`, with the critic's art notes already in the code.
