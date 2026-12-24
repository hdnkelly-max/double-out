# Every screen a player can meet (look-rest, 24 Dec 2026)
One line per surface. **New look** is the state on the branch named in Owner: `yes` = redrawn in the one style and seen in a still, `part` = on the tokens but not finished, `no` = still old. Stills: `tools/look/rest.js` (part/still) unless another rig is named.
Owners: title, home, ui, hud, feel, light, venues, board, chars, cast, moments, props, career, online, audio, studio (walk-on and flights), cards, season, **rest** (this branch).

## 1. Getting in
| Surface | Where | Owner | New look |
|---|---|---|---|
| Page loader (percent bar, tips) | tc/s4boot.html, head3.html #loading | title | see title |
| "Getting your player ready" card between matches | game4.js #mgLoad | rest | no |
| Loader help in Messenger and other in-app browsers | v16.js #ldIab | rest | no |
| No 3D on this phone | body4 #noGL | rest | no |
| Sign in | body4 #login, tc/s4set1 | title | see title |
| Title | body4 #title, tc/s4set1 | title | see title |
| Season welcome (returning player, once) | rb/s3 #s3Wel, tc/s4set4 | season | see season |
| "New look, same you" card (once per account) | rb/s3 #s3V3New | rest | no |
| First night back (last season's plaque) | rb/s4living .s4l-first | rest | no |
| Season rollover, two careers found, guest career kept | tc/rollover #s4hold, conflict sheet | rest | no |
| Season paused notice | tc/launch #s4Maint | rest | no |
| Bring back a previous career, start again confirm | v15 #carSheet | rest | no |
| Resume a match that was cut off | game4 #sgResume, #sgNote | rest | no |
| Credits | body4 #credits | rest | no |
| Privacy, terms (plain pages on the site root) | main: privacy.html, terms.html | rest | no (not in src) |

## 2. First run
| Surface | Where | Owner | New look |
|---|---|---|---|
| Choose your player | tc/s4cr2, tc/s4set2 #creator | rest | no |
| Your name (field on the stage) | tc/s4set2 #cName | rest | no |
| Step chip (1 of 3) and Jonno note | tc/s4first .s4fr-tk .s4fr-jon | rest | no |
| Jonno's messages | game4 showMsg #msg, tc/s4ftp | rest | no |
| Throwing lesson, six darts | game4 #lesson | rest | no |
| Lesson done | game4 lessonFinish | rest | no |
| First throw coaching over the board (aim, pull, let go) | tc/s4first #s4Ft, tc/s4tips, tc/s4ring | hud (position), rest (look) | no |
| First result, first cards note | tc/s4first #s4Rw | moments | see moments |
| Tap timing check | game4 #calib | rest | no |

## 3. Home and what appears over it
| Surface | Where | Owner | New look |
|---|---|---|---|
| Home rooms, room list, hotspots, inside and outside | tc/s4house, s4homecz, s4homeslots, s4outside | home | see home |
| Card Room | tc/s4cardroom | home | see home |
| Buy, renovate, repair sheets | tc/s4homeslots .s4hs-sh | home | see home |
| House bought payoff | tc/s4housewow | home | see home |
| Goal line and Calendar sheet | tc/s4objhub .s4oc | rest | no |
| "One of the boys is round" (six moments) | tc/s4cheeky #s4Hm | rest | no |
| Someone is moving you up: choose Lodge or Penthouse | tc/s4house moveOffer | rest | no |
| Spend more than half your bank? | tc/s4house sheet | rest | no |
| Reset my house confirm | tc/s4house .s4rs-cf | rest | no |
| Keep your career safe card and pill | tc/s4keep #s4Keep #s4KeepPill | rest | no |
| Cards are here (after three matches) | tc/core welcome, tc/s4first | rest | no |
| Phone lock screen and message list | tc/s4house .s4ph | rest | no |
| Toasts: home, saved, sponsor note, achievement | .s4hh-toast .s4sp-note #achToasts #s4Toasts | rest (menus), hud (match) | no |
| Menu sheet and settings switches | rb #rbMenuSheet, tc/s4set1 | ui | see ui |

## 4. Circuit and career
| Surface | Where | Owner | New look |
|---|---|---|---|
| Circuit: this week, results, leaderboards | tc/s4phone | ui | see ui |
| Level ladder, city posters, season map | tc/s4phone goal | career | see career |
| Palace season screen | rb/s4palace | career | see career |
| Rivals | rb/s4living rivals | rest | no |
| A rival's profile | rb/s4living profile | rest | no |
| The Back Page and a story | rb/s4living gazette, story | rest | no |
| Hall of Fame, a season, a plaque | rb/s4living hof, plaque | rest | no |
| Hall of Fame loading, failed, empty | rb/s4living | rest | no |
| No rivals yet, no paper yet | rb/s4living | rest | no |
| Pairs night: pick your partner | tc/s4pick .s4pk | rest | no |
| Sponsor offers | tc/s4spons sheet list | rest | no |
| Contract | tc/s4spons contract | rest | no |
| Signed | tc/s4spons reveal | rest | no |
| Sponsor's parcel | tc/s4spons parcel | rest | no |
| Sponsor row on the Circuit | tc/s4spons card | ui | see ui |
| Match bets, slip, settled, shut | tc/s4house tabSheet, tc/tab | rest | no |
| Money match offer | tc/s4set5 #s4mm | rest | no |
| Exhibition poster | tc/core poster, tc/s4set5 | rest | no |
| Moved up, moved down card | rb/s3 promo, tc/s4set5, tc/s4promo | rest | no |
| Best leg record strip | rb/s3 #s3Rec | rest | no |
| Skip weeks sheet | rb/s4hub skip | rest | no |
| Practice drills list | rb/rb practice, rb/s4hub | rest | no |
| Doubles drill picker | game4 d9BriefHtml | rest | no |
| Drill result | game4 drill result | rest | no |
| Mates leaderboard (old hub board) | game4 renderBoard | rest | no |

## 5. You
| Surface | Where | Owner | New look |
|---|---|---|---|
| Locker: loadout, stats, cards, trophies | rb/rb locker | ui | see ui |
| Edit look (from the Locker) | #creator editing | rest | no |
| Wardrobe slots: shirt, flights, walk-on, celebration, title | tc/core loadout, pickSlot | rest | no |
| Walk-on song picker | tc/walkon | studio | see studio |
| Flight studio | (new) | studio | see studio |
| Binder, card viewer, trades | tc/core binder, trades | cards | see cards |
| Trophy cabinet 3D | tc/cab3d | props | see props |
| Achievement tiers | tc/s4set2 tiers | rest | no |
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
| Quit the match confirm | v13, game4 quitMatch | rest | no |

## 7. The Run
| Surface | Where | Owner | New look |
|---|---|---|---|
| Jonno explains, fresh or daily | game4 startRun #msg | rest | no |
| Draft a card (opening, won, lost) | game4 showPerkPick #perk | rest | no |
| Pick your route, the boss | game4 showRunRoute | rest | no |
| Run hub: lives, hand, next | rb tonight for a run, #hxRun | rest | no |
| Run over | result screen, run block | moments | see moments |

## 8. Mates and online
| Surface | Where | Owner | New look |
|---|---|---|---|
| Play online, room, lobby, rules, records | body4 #friends | online | see online |
| Your name first | game4 #nameGate | rest | no |
| Pick your walk-on before the bull | v09 #walkAsk | online | see online |
| Cup night bracket | v10 #cupBox | online | see online |
| Pub rules, side bets, ability cards, sips | game4 #betRound #betReveal, v09 #rulesOv | online | see online |
| Quick chat | game4 #chatPanel | online | see online |

## 9. When something is wrong
| Surface | Where | Owner | New look |
|---|---|---|---|
| Offline, saved on this phone, back online | tc/s4offline #s4off | rest | no |
| Update ready, update pill | v09 #verGate #vgPill | rest | no |
| Page opened with no connection | (missing) offline page | rest | no |
| Save paused, save conflict | tc/rollover | rest | no |
| Broken picture or model (stand-in) | tc/s4fallback | chars | see chars |

## 10. Outside the game
| Surface | Where | Owner | New look |
|---|---|---|---|
| App icon, home-screen name, splash colour | icon-*.png, manifest | rest | no |
| Favicon | head3.html | rest | no |
| Link picture in Messenger | (missing) og:image | rest | no |
| Invite text | game4, tc/s4friend | online | see online |
| Emails | none sent by the game (Google sign-in only) | n/a | n/a |

## Old art still reachable
Filled in by the sweep (section 11), after the first round.
