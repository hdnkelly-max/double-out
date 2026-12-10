# Screen inventory, live build, 390x844
Build: origin/src 78b30349 (TOPS v6.48, Season 4, ?s4=1 default), headless Chromium (swiftshader), real renders, no mocks. 1x scale.
Sheets (4, each under 700 KB): sheet_01_shell_hub_economy, sheet_02_locker_shop_customise, sheet_03_match_rewards, sheet_04_venues_run. Every screen is also in screens/ as its own JPEG. Scripts that drove the game (its own hooks) are in scripts/.

## Could not reach, or reached only in part
- Dart in flight and landing: pointer events on the pull area did not release a dart in my harness (score stayed 501). The 180 and ton-checkout moments, leg won, match won and results ARE real. Needs a real-device or touch-driven capture.
- Pairs night: the pub league week 2 booking still showed the singles intro. Not reached.
- Season screens: Circuit this-week, rivals and hall of fame reached; Back Page, results and leaderboards tabs not opened; season-end and promotion plates only via the promotion poster.
- Login: shows "Can't reach the server" because Supabase is blocked in my box. Real login state not captured. Cloud/online lobby and room not reached (needs network).
- Venue hub: house hub looks the same at every tier (always Tui Shed), so "each venue" is shown through the match screens (Kauri Arms, Regional, DPNZ, Trans-Tasman, Wigan, Alexandra Palace). The Club (RSA) match is in sheet 3 (pre-match intro, aiming).
- Practice drill running (sheet 2, 11) shows the old five-tab nav (Play, Career, Store, Player, Practice) not the new Home, Circuit, Mates, Shop, Locker bar.
- The Run: intro and card draft reached; a Run match, lives and Run results not reached.
- Walk-on, Big Stage and rewards plates beyond level-up and pack opening (flight, shirt, cash plates) not separately triggered.

## Things I saw while capturing (for the audit, not fixes)
- The TOPS logo mark in the match header and title is a broken image unless s3/assets/ui/tops_mark.svg exists. It is not in src (lives in brand/tops-logo-v2/prod). I copied it for these captures. Check ship step copies it.
- Results screen (sheet 3, 6): the "Pending +300" row text overlaps the XP bar ("PAID AT THE END" collides with the bar).
- Locker stats ring shows 20 on every stat for a level-7 career, hub shows level 1 on the Town screen and 7 elsewhere (seed artefact, not checked).
