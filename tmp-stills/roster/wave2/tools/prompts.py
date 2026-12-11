import json
T="""Use the attached image as a strict style anchor: same realistic bobblehead proportions (head about 35% of total height), same skin rendering, same soft studio lighting, same level of detail. Do not copy any face from the anchor. Create ONE new character.
Character: {n}, {d}. Hair baked into the head shape, no loose strands, nothing over the ears or neck. Keep natural skin contour shading, do not lighten the skin.
Pose and framing: orthographic front view, full body, head to feet in frame, head facing the camera, symmetrical A-stance with arms about 23 degrees away from the body (arms clear of the torso), open relaxed hands with all five fingers visible and separate, no fists, feet flat on the ground and apart, centred, plain flat #808080 background, no shadow on the ground, no props, no darts, no text, no logo.
Clothing: plain short-sleeve collared polo with two buttons in flat mid-grey #808080 (exact flat colour, no stripes, no logo, no shading tint), charcoal trousers, black trainers.
Fixes: clear visible neck between head and collar, hands not fused or mitten-shaped, head size locked to the anchor proportions, feet flat and separate, sleeves not tight enough to merge with the arms."""
C=[
("tbenrobb","Ben Robb","m","man, about 38, lean build, Pakeha, light skin, short sandy-brown hair with a neat side part, light stubble, calm neutral expression, mouth closed"),
("thaupai","Haupai Puha","m","man, about 45, heavy stocky build, Maori, medium-brown skin, short black curly hair, neat black goatee, warm closed-mouth smile"),
("tkayden","Kayden Milne","m","man, about 24, slim build, Pakeha, fair skin, bleached blond short textured hair with a faded undercut, clean shaven, cocky half-smile, mouth closed"),
("tjonny","Jonny Tata","m","man, about 35, slim average build, Indian-New Zealander, warm brown skin, black hair side parted and combed neatly, trimmed short black beard, friendly neutral expression, mouth closed"),
("thone","Hone Rata","m","man, about 61, tall and wiry build, Maori, medium-brown skin with deep lines, short grey hair, grey moustache, serious focused expression, mouth closed"),
("tblair","Blair Simmons","f","woman, about 29, athletic average build, Pakeha, fair skin with light freckles, auburn hair tied in a high bun close to the head, determined neutral expression, mouth closed, feminine face with soft jaw"),
("tpita","Pita Lelei","m","man, about 36, very big heavy build with broad shoulders and a round belly, Samoan, deep-brown skin, short black curly hair, round face, clean shaven, big warm smile with closed lips"),
("tscott","Scott Mabey","m","man, about 51, average build, Pakeha, ruddy light skin, bald crown with short grey sides, white goatee, thin rimless glasses with clear lenses, dry neutral expression, mouth closed. Glasses compact so they read in profile"),
("trangi","Rangi Meihana","f","woman, about 47, stocky solid build, Maori, medium-brown skin, long dark wavy hair worn loose and tucked behind the ears, warm confident expression, mouth closed, feminine face with soft jaw"),
("tjosh","Josh Teddy","m","man, about 22, tall slim lanky build, Tongan-New Zealander, brown skin, tight skin fade with short curly top, light stubble, relaxed grin with closed lips"),
("tcody","Cody Harwood","m","man, about 41, muscular broad build, Pakeha, tanned skin, medium brown wavy hair swept back, thick brown moustache with light stubble, intense neutral expression, mouth closed"),
("tkane","Kane Lister","m","man, about 63, slim narrow build, Chinese-New Zealander, light-olive skin, short silver-grey hair neatly combed, clean shaven, gentle neutral expression, mouth closed"),
("tfallon","Fallon Sherrock","f","woman, about 32, slim average build, Pakeha, fair skin, long straight blonde hair worn down past the shoulders and behind the ears, confident smile with closed lips, feminine face with soft jaw. Hair baked tight to the head and shoulders, no loose strands"),
("tmaree","Maree Cooper","f","woman, about 56, medium-heavy soft build, Pakeha, light skin, short silver-white bob haircut ending above the collar, warm closed-mouth smile, feminine face with soft jaw"),
]
json.dump([{"key":k,"name":n,"sex":s,"prompt":T.format(n=n,d=d)} for k,n,s,d in C],open("prompts.json","w"),indent=1)
for k,n,s,d in C: open(f"{k}_prompt.md","w").write(T.format(n=n,d=d))
