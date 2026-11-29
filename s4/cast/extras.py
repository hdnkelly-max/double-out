import json
cast=json.load(open('cast.json')); taken={p['nick'].lower() for p in cast}
# Player-earned nicknames: the career offers one when a stat trigger fires; player can accept, keep the old one, or pick from earned list.
NICK=[
 # id, nickname, trigger (career stats), copy shown on the offer card
 ('cannon','The Cannon','180s>=10 (career)','Ten maximums. The Kauri Arms has started calling you The Cannon.'),
 ('maximum','Mr Maximum / Ms Maximum','180s>=3 in one match','Three 180s in one night. Someone wrote it on the chalkboard.'),
 ('locksmith','The Locksmith','checkouts>=100, count>=5','Five ton-plus checkouts. You open doubles like doors.'),
 ('coolhands','Cool Hands','won a deciding leg on a 2-dart finish x3','Three deciders, ice cold every time.'),
 ('houdini','Houdini','won from 2+ legs down x3','Down and out, then not. Three times now.'),
 ('bullseye','Bullseye','bull finishes>=3','Three bull finishes. The RSA has a new party trick to talk about.'),
 ('express','The Express','legs in <=15 darts x5','Five legs in 15 darts or fewer. Blink and it is over.'),
 ('doubletrouble','Double Trouble','double % >=45 over 20 legs','Nearly half your darts at a double go in. The locals have noticed.'),
 ('metronome','The Metronome','3-dart avg variance lowest in league over a month','Same score, every visit. Tick, tock.'),
 ('tonup','Ton-Up','100+ visits>=50 (career)','Fifty ton-plus visits. Ton-Up it is.'),
 ('hustler','The Hustler','money matches won>=5','Five money matches, five wins. Keep an eye on your wallet.'),
 ('pride','The Pride of Tui Downs','won any title while home venue = Kauri Arms','Local hero. They put your photo up behind the bar.'),
 ('kauriKid','The Kauri Kid','won League Night before week 6 of season 1','New in town and already top of the board.'),
 ('giantkiller','Giant Killer','beat a player 2+ tiers above','You beat someone way out of your league. Word gets around.'),
 ('ironman','Iron','played 30 matches without a 3-match losing run','Never two bad nights in a row.'),
]
bad=[n for _,n,_,_ in NICK if n.lower() in taken]
assert not bad, bad
# Sponsors: fictional. Tier gate, what they pay (cosmetics + small cash), the target, and the drop rule.
SP=[
 # tier, id, name, pays, target, notes
 ('club','golden_fry','Golden Fry','Name on the menu board + $15 a week + sleeve patch','Win 2 of your next 4 league nights','Main street chippy. Offered by the owner in the queue.'),
 ('club','kauri_savings','Kauri Savings','Chest patch + $20 a week','3-dart average 45+ across the month','Local credit union. Raewyn at the RSA bar.'),
 ('club','ruas_dairy','Rua\'s Dairy','Free pie after every win + sleeve patch','Reach the Kauri Cup final','Aunty Rua backs a local.'),
 ('club','tui_autos','Tui Downs Autos','Back print + $25 a week','No 3-match losing run this month','Mo\'s garage.'),
 ('opens','ridgeline_utes','Ridgeline Utes','Full shirt colourway + $60 a week + walk-on banner','Quarter-final or better in 2 of the next 3 Opens','Regional brand: first proper shirt deal.'),
 ('opens','manuka_mile','Manuka Mile Honey','Flights colourway + $40 a week','Average 55+ across an Open','Regional brand.'),
 ('opens','paddock_boots','Paddock Boots','Sleeve + back + $45 a week','Win one Regional Open this season','Regional brand.'),
 ('dpnz','longcloud','Longcloud Mobile','Full kit + walk-on graphic + $150 a week','Top 8 on the DPNZ Order of Merit at mid-season','Tour-level deal.'),
 ('dpnz','kowhai_freight','Kowhai Freight','Chest + dart case + $120 a week','Reach 2 DPNZ semi-finals this season','Tour-level deal.'),
 ('tt','ironsand','Ironsand Steel','Trans-Tasman kit + $200 a week','Win a match on Australian soil','Trans-Tasman deal.'),
]
RULES={'missTwice':'Miss the target in two review windows in a row and the sponsor drops you (polite letter, cosmetics locked, cash stops).',
 'window':'Each sponsor reviews at the end of its target window (4 league nights, a month, or an event).',
 'max':'Max 1 sponsor at Club, 2 at Opens, 3 at DPNZ and above. A new offer can replace one.',
 'cosmetics':'Patches and colourways come from the Vinyl shirt canvas texture; this is also the per-player shirt branding ChatGPT asked for on the cast.'}
json.dump({'nicknames':[dict(id=a,nick=b,trigger=c,copy=d) for a,b,c,d in NICK]},open('nicknames.json','w'),indent=1,ensure_ascii=False)
json.dump({'sponsors':[dict(tier=a,id=b,name=c,pays=d,target=e,notes=f) for a,b,c,d,e,f in SP],'rules':RULES},open('sponsors.json','w'),indent=1,ensure_ascii=False)
print(len(NICK),len(SP))
