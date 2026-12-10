from fontTools.ttLib import TTFont
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen
import os,json
FD='node_modules/@fontsource/'
FONTS={'bebas':FD+'bebas-neue/files/bebas-neue-latin-400-normal.woff','barlow':FD+'barlow-condensed/files/barlow-condensed-latin-700-normal.woff','inter':FD+'inter/files/inter-latin-800-normal.woff','alfa':FD+'alfa-slab-one/files/alfa-slab-one-latin-400-normal.woff','raj':FD+'rajdhani/files/rajdhani-latin-700-normal.woff','osw':FD+'oswald/files/oswald-latin-700-normal.woff','arch':FD+'archivo-black/files/archivo-black-latin-400-normal.woff','play':FD+'playfair-display/files/playfair-display-latin-700-normal.woff','mont':FD+'montserrat/files/montserrat-latin-800-normal.woff','jos':FD+'josefin-sans/files/josefin-sans-latin-700-normal.woff','barlowsb':FD+'barlow-condensed/files/barlow-condensed-latin-600-normal.woff'}
_c={}
def font(k):
    if k not in _c:_c[k]=TTFont(FONTS[k])
    return _c[k]
def text_path(t,fk,size,ls=0):
    f=font(fk);gs=f.getGlyphSet();cmap=f.getBestCmap();upm=f['head'].unitsPerEm;sc=size/upm
    x=0;d=[]
    for ch in t:
        g=cmap.get(ord(ch))
        if g is None:continue
        pen=SVGPathPen(gs);tp=TransformPen(pen,(sc,0,0,-sc,x,0));gs[g].draw(tp);d.append(pen.getCommands())
        x+=gs[g].width*sc+ls
    return ' '.join(d),x-ls
# marks drawn in 64x64, fill with colours c1 (primary), c2 (secondary)
def mark(slug,c1,c2):
    M={
    'darts_premium':f'<path d="M32 6 L50 52 L32 42 L14 52 Z" fill="{c1}"/><rect x="10" y="56" width="44" height="3" fill="{c2}"/>',
    'barrels':f'<path d="M32 4 L57 18 L57 46 L32 60 L7 46 L7 18 Z" fill="{c1}"/><path d="M17 22 L24 44 L32 28 L40 44 L47 22" fill="none" stroke="{c2}" stroke-width="6" stroke-linejoin="miter"/>',
    'flights':f'<path d="M8 32 L40 10 L58 32 L40 54 Z" fill="{c1}"/><path d="M18 42 L44 20" stroke="{c2}" stroke-width="4"/><path d="M26 48 L50 28" stroke="{c2}" stroke-width="2.5"/>',
    'brew':f'<circle cx="32" cy="32" r="27" fill="{c1}"/><circle cx="32" cy="32" r="19" fill="none" stroke="{c2}" stroke-width="3"/><circle cx="32" cy="32" r="11" fill="none" stroke="{c2}" stroke-width="3"/><circle cx="32" cy="32" r="3.5" fill="{c2}"/>',
    'electric':f'<circle cx="32" cy="32" r="27" fill="none" stroke="{c1}" stroke-width="5"/><path d="M36 10 L20 36 H31 L27 54 L44 27 H33 Z" fill="{c1}"/>',
    'tools':f'<path d="M4 54 L24 16 L34 34 L42 22 L60 54 Z" fill="{c1}"/><path d="M24 16 L30 27 L24 32 L18 27 Z" fill="{c2}"/>',
    'freight':f'<rect x="6" y="14" width="52" height="10" fill="{c1}"/><rect x="6" y="27" width="52" height="10" fill="{c1}" opacity=".75"/><rect x="6" y="40" width="52" height="8" fill="{c1}" opacity=".5"/><path d="M6 58 Q19 52 32 58 T58 58" fill="none" stroke="#5E9EC4" stroke-width="3.5"/>',
    'apparel':f'<circle cx="32" cy="32" r="26" fill="{c1}"/><path d="M32 6 Q50 32 32 58" fill="none" stroke="{c2}" stroke-width="4"/><path d="M6 32 H58" stroke="{c2}" stroke-width="3"/>',
    'precision':f'<path d="M8 46 L8 20 L22 32 L32 12 L42 32 L56 20 L56 46 Z" fill="{c1}"/><rect x="8" y="50" width="48" height="6" fill="{c2}"/>',
    'marine':f'<path d="M32 6 V50" stroke="{c1}" stroke-width="5"/><path d="M32 10 L54 42 H32 Z" fill="{c1}"/><path d="M32 18 L16 42 H32 Z" fill="{c2}"/><path d="M8 54 Q20 48 32 54 T56 54" fill="none" stroke="{c1}" stroke-width="3.5"/>',
    'darts_mono':f'<path d="M10 12 V34 A22 22 0 0 0 54 34 V12" fill="none" stroke="{c1}" stroke-width="7"/><rect x="29" y="6" width="6" height="42" fill="{c2}"/><path d="M32 54 L27 60 H37 Z" fill="{c1}"/>',
    'boards':f'<circle cx="32" cy="32" r="25" fill="none" stroke="{c1}" stroke-width="11" stroke-dasharray="15 4.6" transform="rotate(-11 32 32)"/><circle cx="32" cy="32" r="7" fill="{c2}"/>',
    'darts_pro':f'<path d="M6 42 A26 26 0 0 1 58 42 Z" fill="{c1}"/><rect x="6" y="46" width="52" height="6" fill="{c2}"/><rect x="14" y="55" width="36" height="5" fill="{c2}"/>',
    'cases':f'<rect x="4" y="19" width="56" height="30" rx="12" fill="{c1}"/><path d="M6 31 H58" stroke="{c2}" stroke-width="3.5"/><rect x="40" y="26" width="12" height="10" rx="4" fill="{c2}"/>',
    'darts_spare':f'<path d="M12 6 H29 V40 H56 V58 H12 Z" fill="{c1}"/><path d="M36 6 H56 V26 Z" fill="{c2}"/>',
    }
    return M[slug]
B=[
 dict(slug='darts_premium',name='Northline Darts',l1='NORTHLINE',l2='DARTS',font='bebas',c1='#BFE3F5',c2='#5B8DB8',bg='#0F2342',fg='#BFE3F5',sector='premium darts',tier=2,role='title sponsor of the Opens and the equipment shop board',note='ice blue on ink navy'),
 dict(slug='barrels',name='Tungsten Works',l1='TUNGSTEN',l2='WORKS',font='barlow',c1='#FF7A1A',c2='#14161A',bg='#2B2F36',fg='#F1ECE2',sector='barrels and metal',tier=3,role='barrel supplier, DPNZ stage skirt',note='molten orange on gunmetal'),
 dict(slug='flights',name='Vanewright',l1='VANEWRIGHT',l2='FLIGHTS & SHAFTS',font='mont',c1='#19B3A6',c2='#FFFFFF',bg='#0C2F2C',fg='#FFFFFF',sector='flights and shafts',tier=2,role='flights supplier, club and regional boards',note='teal on deep green-black'),
 dict(slug='brew',name='Kauri Brewing Co',l1='KAURI',l2='BREWING CO',font='alfa',c1='#2E7A52',c2='#EADFBE',bg='#EADFBE',fg='#1E4D35',sector='beer',tier=0,role='the pub brand: Kauri Arms bar sign, club banner',note='kauri green on cream'),
 dict(slug='electric',name='Voltmere Electrical',l1='VOLTMERE',l2='ELECTRICAL',font='raj',c1='#6D4AFF',c2='#FFFFFF',bg='#F4F2FF',fg='#2A1E80',sector='electrical trade',tier=1,role='first local trade sponsor, club wall board',note='electric violet on white'),
 dict(slug='tools',name='Ridgeback Tools',l1='RIDGEBACK',l2='TOOLS',font='osw',c1='#B4532A',c2='#F1ECE2',bg='#D9D2C5',fg='#3A2A22',sector='tools',tier=3,role='tool trade sponsor, Tour lane barrier',note='burnt sienna on stone'),
 dict(slug='freight',name='Tidewater Freight',l1='TIDEWATER',l2='FREIGHT',font='arch',c1='#1B5E8A',c2='#E8D9B0',bg='#E8D9B0',fg='#10384F',sector='shipping and logistics',tier=4,role='Trans-Tasman travel sponsor, flights and freight sponsor',note='ocean blue on sand'),
 dict(slug='apparel',name='Parallel Sportswear',l1='PARALLEL',l2='SPORTSWEAR',font='inter',c1='#C6F135',c2='#111111',bg='#111111',fg='#C6F135',sector='apparel',tier=4,role='shirt sponsor, the kit shop and the player shirt',note='lime on black'),
 dict(slug='precision',name='Crown Precision',l1='CROWN',l2='PRECISION',font='play',c1='#C9CED6',c2='#8A919C',bg='#16181D',fg='#E4E7EC',sector='precision darts',tier=6,role='Palace title sponsor (silver, not gold: gold stays TOPS prestige)',note='platinum silver on black'),
 dict(slug='marine',name='Lanyard Marine',l1='LANYARD',l2='MARINE',font='jos',c1='#C86B85',c2='#F1ECE2',bg='#2A2327',fg='#F1ECE2',sector='boats and marine',tier=5,role='Pro Tour bay board',note='slate rose on aubergine charcoal'),
 dict(slug='darts_mono',name='Oxbow Darts',l1='OXBOW',l2='DARTS',font='bebas',c1='#F1ECE2',c2='#CFCAC0',bg='#15151A',fg='#F1ECE2',sector='steel-tip barrels and sets',tier=4,role='Pro Tour set sponsor, Unicorn slot (doc 157)',note='bone on black, the one monochrome brand'),
 dict(slug='boards',name='Tarnwick Boards',l1='TARNWICK',l2='BOARDS',font='arch',c1='#D6409F',c2='#F1ECE2',bg='#1A1020',fg='#F5C6E4',sector='bristle and electronic boards',tier=4,role='board sponsor, venue wall and Bull\'s slot (doc 157)',note='fuchsia on plum black'),
 dict(slug='darts_pro',name='Skerry Darts',l1='SKERRY',l2='DARTS',font='barlow',c1='#9BAA5E',c2='#E9EDD2',bg='#1D2216',fg='#E9EDD2',sector='pro-grade barrels and flights',tier=5,role='Pro Tour barrel sponsor, Target slot (doc 157)',note='lichen olive on dark moss'),
 dict(slug='cases',name='Corvane Cases',l1='CORVANE',l2='CASES & KIT',font='mont',c1='#7C93A8',c2='#263340',bg='#E6EAEE',fg='#263340',sector='cases, wallets and kit',tier=5,role='second tier 5 sponsor, Winmau slot (doc 157)',note='steel blue on pale grey, the second light-ground brand after Kauri'),
 dict(slug='darts_spare',name='Larkhill Darts',l1='LARKHILL',l2='DARTS',font='osw',c1='#2F6BFF',c2='#F1ECE2',bg='#0A0E1F',fg='#DCE6FF',sector='all-round darts',tier=4,role='SPARE: flex for tier 4 or 5, unassigned',note='cobalt on night blue'),
]
os.makedirs('svg',exist_ok=True)
for b in B:
    m=mark(b['slug'],b['c1'],b['c2'])
    # lockup: mark + two-line wordmark outlined
    d1,w1=text_path(b['l1'],b['font'],46,2);d2,w2=text_path(b['l2'],'inter' if False else b['font'],22,5)
    W=max(w1,w2);gap=18;x0=64+gap
    svg=f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {int(x0+W+16)} 80" width="{int(x0+W+16)*3}" height="240" role="img" aria-label="{b["name"]}"><rect width="100%" height="100%" rx="6" fill="{b["bg"]}"/><g transform="translate(8,8)">{m}</g><g fill="{b["fg"]}"><path transform="translate({x0},46)" d="{d1}"/><path transform="translate({x0},70)" d="{d2}" opacity=".85"/></g></svg>'
    open(f'svg/brand_{b["slug"]}.svg','w').write(svg)
    open(f'svg/mark_{b["slug"]}.svg','w').write(f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" width="256" height="256">{m}</svg>')
json.dump(B,open('brands.json','w'),indent=1)
print(len(B))
