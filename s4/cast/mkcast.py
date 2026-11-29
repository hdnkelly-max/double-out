import json
SK={'p1':0xf0c3a0,'p2':0xe8b08a,'p3':0xe2a17e,'m1':0xc98a5c,'m2':0xa8693f,'m3':0x8a5634,'d1':0x6e4128,'d2':0x4e2e1c,'a1':0xe9be93}
HC={'blk':0x141010,'drk':0x3a2618,'brn':0x5a3a22,'aub':0x8a3b1c,'gin':0xb4521c,'blo':0xd9a441,'pla':0xe9d39a,'gry':0x9a9690,'wht':0xd8d4ce,'pink':0xd85a8a,'blu':0x3a6ad8}
SH={'blk':0x1c1c1c,'red':0xd81e2a,'wine':0x7a1f2b,'navy':0x1d2b55,'teal':0x0f7a77,'grn':0x1f6b3a,'gold':0xd9a12b,'purp':0x5b2a86,'oran':0xe0702a,'sky':0x3f8fd8,'wht':0xf2f2f2,'gry':0x5a5e66,'pink':0xd85a8a,'bwn':0x6b4128}
# id, name, nick, level, home, style, line, sponsor, walkon, look(body,skin,hair,hairC,face,beardC,shirt,stripe,extras)
C=[
# PUB (Kauri Arms league + Kauri Cup) 11
('bigmal','Big Mal','The Hammer','pub','Kauri Arms','power','Throws like he is angry at the board and usually is.','Harris Haulage','big pub-rock stomp',('heavy','m2','buzz','blk','full','blk','blk','red','')),
('shazza','Shazza','The Shark','pub','Kauri Arms','finisher','Runs the meat raffle, reads your face, checks out on 2 every time.','Tui Downs Meat Raffle','80s power ballad',('female','p3','spiky','pla','clean',None,'wine','wht','earring')),
('pete','Pete the Plumber','Drainpipe','pub','Kauri Arms','steady','Comes straight from a job, still in the hi-vis, never misses a Thursday.','Pete Plumbing & Gas','novelty sea shanty',('heavy','p2','short','gin','full','gin','oran','blk','tiara')),
('deano','Deano Marsh','Dead-Eye Deano','pub','Kauri Arms','showman','Kauri Arms legend who peaked in 1997 and will tell you about it.','Marsh Muffler & Exhaust','glam-rock anthem',('standard','p2','mullet','blo','walrus','blo','wine','blk','')),
('jonno','Jonno','The Quiff','pub','Kauri Arms','streaky','Plumber\'s apprentice with a perfect quiff and no patience.','Golden Fry','skate-punk riff',('standard','m1','quiff','brn','stubble','brn','blk','red','')),
('aunty_rua','Aunty Rua Tipene','Aunty','pub','Kauri Arms','steady','Has played Thursdays since before you were born and still beats the young ones.','Rua\'s Dairy','Māori showband classic',('female','m2','bun','gry','clean',None,'grn','gold','glasses')),
('kev','Kev Marsh','The Kettle','pub','Kauri Arms','nervy','Deano\'s little brother, shakes like a leaf until the third beer.','Marsh Muffler & Exhaust','pub-rock cover',('skinny','p2','short','blo','stubble','blo','sky','wht','')),
('mo','Mo Abdullah','The Mechanic','pub','Kauri Arms','steady','Fixes half the town\'s cars and treats every leg like a tune-up.','Tui Downs Autos','80s synth-pop',('standard','m1','buzz','blk','full','blk','gry','oran','')),
('lisa','Lisa Tane','The Librarian','pub','Kauri Arms','finisher','Quiet, polite, and counts the checkout before you have pulled your darts.','Tui Downs Library Quiz Night','string-quartet cover',('female','m2','ponytail','blk','clean',None,'navy','wht','glasses')),
('sione','Big Sione Latu','The Fridge','pub','Kauri Arms','power','Front-row forward on Saturdays, front-row thrower on Thursdays.','Downs Rugby Club','haka drums',('muscle','d1','buzz','blk','goatee','blk','red','wht','')),
('gaz','Gaz Pritchard','Gazza','pub','Kauri Arms','showman','Hecklers love him; he heckles himself first.','Gaz\'s Lawns','90s Britpop chorus',('heavy','p1','horseshoe','gry','walrus','gry','grn','wht','')),
# CLUB (RSA, Interclub, Waitakere Open) 11
('tama','Tama Rewiri','Te Kaha','club','Tui Downs RSA','power','RSA club champ three years running, never smiles until the last double.','Rewiri Builders','taiaha-drum walk',('muscle','m3','curly','blk','stubble','blk','blk','red','')),
('mia','Mia Tane','The Professor','club','Tui Downs RSA','finisher','Maths teacher. Knows every checkout path and corrects yours.','Tui Downs College','classical crossover',('female','m2','bun','drk','clean',None,'purp','gold','glasses')),
('colonel','Bill "Colonel" Hendry','The Colonel','club','Tui Downs RSA','steady','Ex-army, RSA committee, starts every match with a handshake that hurts.','RSA Poppy Fund','military march',('standard','p1','short','wht','walrus','wht','navy','red','')),
('anika','Anika Sharma','The Surgeon','club','Tui Downs RSA','finisher','Nurse on night shift, plays like she is stitching: neat, calm, deadly.','Downs Medical Centre','Bollywood brass',('female','a1','ponytail','blk','clean',None,'teal','wht','')),
('rangi','Rangi Morehu','Rocket','club','Tui Downs RSA','power','Fastest thrower in the club; three darts gone before you blink.','Morehu Scaffolding','drum and bass',('skinny','m3','mohawk','blk','clean',None,'blk','oran','band')),
('dale','Dale Fitzgerald','The Bank Manager','club','Tui Downs RSA','steady','Never takes a risk, never misses a payment, never misses tops.','Kauri Savings','smooth jazz',('standard','p2','swept','brn','clean',None,'navy','wht','glasses')),
('tia','Tia Fonoti','The Tide','club','Tui Downs RSA','streaky','Comes in waves: nothing for six legs, then 180, 180, ton-forty.','Fonoti Fale Kitchens','island reggae',('female','m3','curly','blk','clean',None,'sky','wht','earring')),
('nev','Nev Doherty','Nev the Rev','club','Tui Downs RSA','nervy','Part-time vicar who prays before every double and still bounces out.','St Barnabas Op Shop','gospel organ',('skinny','p1','horseshoe','wht','clean',None,'gry','wht','glasses')),
('ricky','Ricky Huang','The Calculator','club','Tui Downs RSA','finisher','Owns the dumpling shop, finishes 121 like he is giving change.','Golden Dragon Dumplings','K-pop drop',('standard','a1','short','blk','clean',None,'red','gold','')),
('bazza','Bazza Coombes','Bulldog','club','Tui Downs RSA','grinder','Never quits a leg. Drags every match to a decider.','Coombes Concrete','heavy-metal riff',('heavy','p3','buzz','brn','goatee','brn','blk','gry','cap')),
('hemi','Hemi Walker','The Whisper','club','Tui Downs RSA','steady','Barely speaks, barely moves, barely misses.','Walker Fencing','slow blues',('standard','d1','short','blk','stubble','blk','grn','blk','')),
# OPENS (regional) 10
('shane','Shane Bell','The Ringer','opens','Waikato','showman','Turns up to every regional with a new shirt and a new excuse.','Bell Motors Hamilton','country-rock',('standard','p2','quiff','blo','goatee','blo','oran','blk','')),
('kahu','Kahu Ngata','The Hawk','opens','Northland','finisher','Watches the board like prey and waits for the double.','Ngata Fishing Charters','Northland reggae',('muscle','m3','ponytail','blk','stubble','blk','teal','wht','')),
('jo','Jo Kirkwood','Jo-Jo','opens','Bay of Plenty','streaky','Kiwifruit packer by day, thunderous scorer by night.','Kirkwood Orchards','pop-punk',('female','p1','spiky','pink','clean',None,'grn','gold','earring')),
('frank','Frank Vailima','Uncle Frank','opens','Manawatū','grinder','Older than the oche, tougher than the board.','Vailima Freight','Samoan siva song',('heavy','d1','short','gry','full','gry','sky','wht','')),
('darcy','Darcy Moana','The Dart Dr','opens','Hawke\'s Bay','finisher','Physio who fixes your shoulder then beats you 4-0.','Bay Physio','indie-rock',('standard','m2','curly','drk','clean',None,'wine','gold','')),
('ange','Ange Te Rangi','Angel','opens','Auckland','power','Hits trebles like she is angry at them; smiles at you after.','Te Rangi Tattoo','hip-hop beat',('female','m3','spiky','blk','clean',None,'blk','pink','earring')),
('kurt','Kurt Lowe','The Lowe-Down','opens','Waikato','nervy','Brilliant in the practice room, wobbles under the lights.','Lowe Electrical','synthwave',('skinny','p1','swept','aub','stubble','aub','gry','sky','glasses')),
('pita','Pita Hohaia','Big Pita','opens','Taranaki','power','Dairy farmer with hands like shovels and a 180 habit.','Hohaia Dairy Farm','farm-boy country',('heavy','m2','buzz','blk','full','blk','grn','wht','cap')),
('reena','Reena Patel','Ruthless','opens','Auckland','finisher','Accountant. Ruthless on doubles, ruthless on your mistakes.','Patel & Co Chartered','bhangra drop',('female','a1','bun','blk','clean',None,'navy','gold','')),
('wiremu','Wiremu "Bill" Takerei','The Laugh','opens','Bay of Plenty','showman','Crowd favourite, cracks a joke after every bust.','Takerei Hangi Co','waiata-rock',('heavy','m3','curly','blk','goatee','blk','red','blk','')),
# DPNZ (national tour) 10
('cole','Cole Brennan','The Ice Man','dpnz','Wellington','steady','DPNZ top seed. Never celebrates, never panics, never loses tops.','Brennan Building Supplies','ambient techno',('standard','p1','short','pla','clean',None,'blk','sky','')),
('marama','Marama Wihongi','The Queen','dpnz','Rotorua','finisher','Two-time national champ; the crowd hushes when she steps up.','Wihongi Geothermal Tours','taonga puoro',('female','m3','ponytail','blk','clean',None,'blk','gold','earring')),
('jake','Jake Tuhoe','Double Dave Jr','dpnz','Hamilton','streaky','Son of a pub legend; carries his dad\'s darts and his dad\'s temper.','Tuhoe Transport','pub-rock',('standard','m2','quiff','blk','stubble','blk','wine','wht','')),
('owen','Owen McKay','The Kilt','dpnz','Dunedin','grinder','Dunedin\'s finest; plays every match like it is a cold southerly.','McKay Woollen Mills','bagpipe rock',('heavy','p1','short','gin','full','gin','grn','navy','')),
('sefa','Sefa Leota','The Hurricane','dpnz','Christchurch','power','Throws so hard the board needs a rest between legs.','Leota Civil','island trap',('muscle','d1','mohawk','blk','goatee','blk','red','blk','')),
('ellie','Ellie Brandt','Brandt-New','dpnz','Christchurch','finisher','Youngest DPNZ winner ever, already bored of the attention.','Southern Gaming Lounge','electro-pop',('female','p2','ponytail','blo','clean',None,'pink','wht','')),
('raj','Raj Dhillon','The Engineer','dpnz','Wellington','steady','Builds bridges, builds legs: brick by brick.','Dhillon Engineering','tabla-electronic',('standard','m1','short','blk','full','blk','gry','oran','')),
('trev','Trev "Tank" Wilson','Tank','dpnz','Auckland','power','Bulldozer of a man with a feather-light release.','Wilson Earthmoving','80s stadium rock',('heavy','p3','bald',None,'walrus','brn','oran','blk','')),
('nikau','Nikau Parata','The Ghost','dpnz','Rotorua','nervy','Silent, pale with nerves, then suddenly 3 darts in the treble.','Parata Forestry','haunting synth',('skinny','m2','swept','blk','clean',None,'blk','gry','')),
('greta','Greta Lindqvist','The Viking','dpnz','Auckland','grinder','Swedish-born, Kiwi-raised, never takes a backward step.','Nordic Bakehouse','folk-metal',('female','p1','bun','pla','clean',None,'navy','sky','')),
# TRANS-TASMAN (Australia, fictional) 8
('bruce','Bruce Kerr','Crocodile','tt','Brisbane','power','Australia\'s captain; loves a sledge, loves a 180 more.','Kerr Outback Tyres','Aussie pub-rock',('heavy','p3','short','brn','walrus','brn','gold','grn','cap')),
('shaz_au','Sharon "Shaz" Doyle','Sheila','tt','Perth','finisher','Perth legend who calls you "darl" while she takes your double.','Doyle Mining Supplies','country-rock',('female','p2','spiky','blo','clean',None,'grn','gold','earring')),
('macca','Macca Rossi','The Wombat','tt','Melbourne','grinder','Short, stocky, impossible to dig out of a leg.','Rossi Pizza & Pasta','Italian disco',('heavy','p3','curly','blk','stubble','blk','gold','grn','')),
('daz_au','Daz Whitford','The Drongo','tt','Sydney','showman','Plays to the crowd, sometimes forgets the board.','Whitford Surf Co','surf-rock',('standard','p2','mullet','blo','stubble','blo','sky','gold','')),
('kylie','Kylie Tran','The Tornado','tt','Sydney','power','Fastest arm in Sydney and proud of it.','Tran Nail & Beauty','EDM drop',('female','a1','ponytail','blk','clean',None,'gold','grn','')),
('nate','Nate Coulter','Cool Hand Nate','tt','Adelaide','steady','Calm as a Sunday barbie.','Coulter Wines','soft rock',('standard','p1','swept','brn','clean',None,'grn','gold','glasses')),
('jarrah','Jarrah Williams','The Boomerang','tt','Darwin','streaky','Always comes back from 3 down.','Williams Cattle Co','didgeridoo-dance',('muscle','d2','curly','blk','goatee','blk','gold','grn','')),
('bluey','Steve "Bluey" Mack','Bluey','tt','Hobart','nervy','Red-headed, so naturally called Bluey; shaky in front of Kiwis.','Mack Fish & Chips','pub-rock',('standard','p1','short','gin','full','gin','grn','gold','')),
]
out=[]
for (i,n,nk,lv,home,st,line,sp,wo,lk) in C:
  body,skin,hair,hc,face,bc,sh,stp,ex=lk
  hx=lambda v:'#%06x'%v
  L={'body':body,'skin':hx(SK[skin]),'hair':'bald' if hair=='bald' else hair,'hairC':hx(HC[hc] if hc else 0x141010),'face':face,'beardC':hx(HC[bc]) if bc else None,'shirt':hx(SH[sh]),'glasses':'glasses' in ex,'band':'band' in ex,'cap':'cap' in ex}
  if 'cap' in ex: L['capC']=hx(SH[stp])
  L={k:v for k,v in L.items() if v is not None}
  card=n in ('Big Mal','Shazza','Pete the Plumber','Deano Marsh','Jonno')
  out.append({'v3card':card,'id':i,'name':n,'nick':nk,'level':lv,'home':home,'style':st,'line':line,'sponsor':sp,'walkon':wo,'look':L})
FIX={ # round 2: one defining feature each, tier dressing
 'kev':dict(hair='buzz',hairC='#5a3a22',glasses=True,face='stubble',beardC='#5a3a22'),
 'daz_au':dict(hair='mohawk',hairC='#e9d39a',face='goatee',beardC='#d9a441'),
 'tia':dict(hair='ponytail'),'darcy':dict(hair='buzz',face='full',beardC='#141010'),
 'wiremu':dict(hair='buzz',face='goatee',cap=True,capC='#d81e2a'),'macca':dict(hair='short',face='walrus',beardC='#141010'),
 'anika':dict(hair='bun',glasses=True),'reena':dict(hair='ponytail',glasses=True),'kylie':dict(hair='spiky',hairC='#d9a441'),
 'ricky':dict(hair='quiff',glasses=True),'gaz':dict(hairC='#b4521c',beardC='#b4521c'),'nev':dict(hair='bald',glasses=True),
 'trev':dict(face='full',beardC='#141010',band=True),'kahu':dict(face='full',beardC='#141010'),'marama':dict(hair='bun'),
 'nikau':dict(hair='quiff',glasses=True),'sione':dict(face='full',beardC='#141010',band=True,hair='mohawk'),
 'sefa':dict(hair='buzz',face='goatee',cap=True,capC='#111111'),'hemi':dict(hair='horseshoe',hairC='#9a9690',face='full',beardC='#9a9690'),
 'cole':dict(glasses=True),'raj':dict(cap=False,face='full'),'jake':dict(hair='mullet'),'greta':dict(hair='spiky',hairC='#e9d39a'),
}
FIX3={ # round 3: ChatGPT R2 look-alike splits
 'ellie':dict(hair='swept',hairC='#efe6cf'),'kylie':dict(hair='ponytail',hairC='#3a2618',band=True),
 'greta':dict(hair='ponytail',hairC='#e0b84a'),'shaz_au':dict(hair='mullet',hairC='#a9824f'),
 'sione':dict(hair='bald',band=False),'tia':dict(hair='curly'),'marama':dict(hair='mullet'),
 'reena':dict(hair='curly',glasses=False,band=True),'bluey':dict(face='walrus',beardC='#b4521c'),
 'nikau':dict(hairC='#7d7a76'),'darcy':dict(hair='short',face='stubble',beardC='#141010'),
 'raj':dict(face='goatee'),'daz_au':dict(hair='buzz',hairC='#e9d39a'),'trev':dict(face='goatee',beardC='#8a8a8a',glasses=True,band=False),
}
FIX4={ # round 4 (doc 92, ChatGPT 64 px check): the two remaining look-alike pairs
 'nate':dict(hair='quiff',hairC='#8f6326',glasses=False),   # was Dale's twin (brown swept hair + round glasses)
 'greta':dict(hair='bun',glasses=True,band=False),          # was Deano's twin (golden hair, ponytail); golden bun + glasses is unique in the cast
}
NICK={'ricky':'The Architect','shaz_au':'The Sting','wiremu':'The Last Laugh','sione':'The Lock'}
NAME={'shaz_au':'Kerry Doyle'}
LINE={'ricky':'Owns the dumpling shop on the main street and finishes 121 without blinking.'}
TIER={'dpnz':['#1c1c1c','#1d2b55','#1c1c1c','#2a2b33'],'tt':['#e0a21c','#1f6b3a'],'club':['#7a1f2b','#1d2b55','#1f6b3a','#7a1f2b']}
k={}
for o in out:
  if o['v3card']: continue
  o['look'].update(FIX.get(o['id'],{})); o['look'].update(FIX3.get(o['id'],{})); o['look'].update(FIX4.get(o['id'],{}))
  o['nick']=NICK.get(o['id'],o['nick']);o['line']=LINE.get(o['id'],o['line']); o['name']=NAME.get(o['id'],o['name'])
  if o['look'].get('hair')=='bald': pass
  t=TIER.get(o['level'])
  if t: i=k.get(o['level'],0); o['look']['shirt']=t[i%len(t)]; k[o['level']]=i+1
  for kk in ('cap','glasses','band'):
    if o['look'].get(kk) is False: o['look'][kk]=False
json.dump(out,open('cast.json','w'),indent=1,ensure_ascii=False)
from collections import Counter; print(len(out), Counter(o['level'] for o in out), Counter(o['look']['body'] for o in out))
