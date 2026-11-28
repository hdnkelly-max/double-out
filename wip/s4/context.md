# TOPS: context for Season 4 planning (read fully)

TOPS is Hayden Kelly's private darts game for himself and 4-5 mates in New Zealand (Lee, Gene, David, Joel, Phil). Never a public release; real pro players and real brands are fine. Web app (Three.js r128, single built index.html) hosted at hdnkelly-max.github.io/double-out, played mostly on phones (Hayden: iPhone, home-screen app from Chrome; David: Android). Backend Supabase. Repo hdnkelly-max/double-out (branch `src` = game source, `main` = built site). A local clone of main is at /tmp/hp (git fetch origin src available).

## The throw (core, protected)
Hold to pull back, release. The aim drifts (sway); a perfect timing window gives a perfect release that lands exactly where aimed (mid T20 with the perfect sound). Slightly off costs slightly, well off is wayward. Difficulty is tuned via the timing window per level, never by changing opponents to match the player. No player-facing control may make the player's own throw easier. Opponent averages are fixed per tier, aligned to real life.

## Seasons
Each season is a full refresh: everyone restarts a new career at Pub league; season-by-season stats kept between mates. Every season must ship with ONE significant headline feature that builds on the game, big enough that mates want to come back.
- Season 1/2: original career (pub team, tiers to the Worlds), skills, shop, cards/collectibles, rival Deano, multiplayer vs mates.
- Season 3 (shipped 4.00 on 19 Nov 2026, patched to 4.32): headline = Circuit career rework mapped to the real NZ pathway: 7 levels (Pub league -> Club -> Regional Opens -> DPNZ Tour -> Trans-Tasman -> Tour Card/Q-School -> the Palace/Worlds), events you choose and pay to enter, ranking points by finish, money overhaul (money buys prestige/cosmetics only, never stats), Best Leg leaderboard between mates, Champion's Year (defend the Worlds), lost Worlds drops you to DPNZ Tour keeping 40% points. New "Vinyl Toy" 3D characters (5 base looks + creator, designer-vinyl/Fall Guys feel), painted venue backdrops, ChatGPT-generated art in the Vinyl style, "Broadcast" black/red TV-graphics brand on splash, calm "studio graphics" on functional screens.
- Season 3 leftovers (built or half built, not yet live): Vinyl v3 figures (hidden behind ?v3=1), venue plates for all 7 levels in the 3D scene, 16 pro look-alike models (MvG, Price, Wright, Littler, Humphries, Aspinall, etc., drafted), trophies/achievements/trophy cabinet/walk-on unlocks (music, confetti, pyro) promised post-launch, prestige-only spends at the top, two-tab save-loss fix (nearly done), rename opponent Tama Rewiri -> Wiremu 'Wi' Rewiri.

## Hayden's stated wishes not yet built
- Top players should play the real pro circuit (PDC Pro Tour events, Grand Slam, MODUS etc.) so the career continues after the Worlds.
- First-person view feel, crowd noise; caller/chalker announces scores (casual at pub, formal PDC style at pro level).
- Story: rival introduced early at the pub, carried through the whole career; celebrations and sledging at pub level.
- Walk-ons: walk out naturally, fist pump, arms up with variations; several walk-on types the player can choose.
- Trophy cabinet front and centre on the career page.
- Exhibitions against named pros should show images resembling them.
- Prefers clickable prototypes to static images. Likes ChatGPT art. Two-tier style (Broadcast splash, calm functional screens).
- Previously NOT wanted (for S3): Mates' League ghosts, Pub Night, Season Pass.

## The problem Season 4 must solve
Season 3 play data (tops_s3_matches): David 71 matches (61-10, 91.5 avg, reached World Championship, best leg 9 darts, 70 x 180s). Hayden 7 matches. Lee, Gene, Joel, Phil: 0 Season 3 matches. Multiplayer: 11 results ever, last 10 Nov. Tester quotes: David "It seems a lot harder than last season"; Lee "Holy shit yea a slightly badly timed [throw]..." and "Can I talk to a fucking human" (frustration with the throw / with bot replies in the feedback chat); David "It was fucked before. Darts would fly off the board if the timing was slightly shit." David couldn't buy shafts in the shop (bug).
So: the top end got too easy for David (86% wins at the Worlds vs target ~50%), the start felt too hard for others, and most mates didn't engage at all.

## Hayden's brief for Season 4 (29 Nov 2026, verbatim)
"discuss with your sub agents and bring me a consolidated package of what season 4 could be. It needs to sound exciting and bring players back who haven't been playing. Be thorough and do research on other darts/sports games. Multiplayer doesn't need to be the focus and instead immersion in career."
He rejected a first list (Pro Tour after the Worlds; async Mates Night; switching on the new look; fix list) as "not big enough to justify a new season". He also saw: One Circuit (shared world with mates), Real Darts Night (score real darts), Broadcast Season (TV presentation + commentary), Real Throw (phone motion flick throw). Steer now: career immersion.

## Writing style for anything Hayden reads
Direct, casual, short sentences, plain words, no jargon, active voice, no em dashes, minimal adjectives. Avoid "ensure", "crucial", "dive".
