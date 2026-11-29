#!/usr/bin/env python3
"""Career's home ladder into Experience's Tui Downs town (wip/s4/town-experience, HOME placeholders). Run it AFTER patch_town.py:
    python3 patch_home.py <town.html from patch_town.py> <out.html> [repo dir]
It swaps the placeholder HOME / UPG tables for Career's real ones (tc/home.js: 7 homes, 4 upgrade ladders that follow Director's
dir-s4-art s4/home props), and the buy rules for Career's: the next home only; never below the tour reserve (two of the cheapest
trips at your level, from tc/circuit.js); the mansion only for a World Champion (ST.champion); an upgrade step needs its home tier.
Upgrades are looks only and move house with you. Every anchor must match exactly once, or the script stops (no silent drift).
In the game, TOPS_HOME (tc/home.js, ?s4=1) is the source and these tables are what it holds."""
import json, subprocess, sys, os
src, dst = sys.argv[1], sys.argv[2]
repo = sys.argv[3] if len(sys.argv) > 3 else os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..', '..'))
js = r'''
const load = f => { const m = { exports: {} }; new Function('module', 'exports', require('fs').readFileSync(f, 'utf8'))(m, m.exports); return m.exports; };
const C = load(process.argv[1] + '/tc/circuit.js'); C.setS4(true); const H = load(process.argv[1] + '/tc/home.js'); H.useCircuit(C);
const NAMES = ['Pub', 'Club', 'Opens', 'DPNZ', 'Trans-Tasman', 'Tour Card', 'Palace'];
const resv = Object.fromEntries(C.LEVELS.map((L, i) => [NAMES[i], H.reserve(C.newCareer({ level: i }))]));
console.log(JSON.stringify({ homes: H.HOMES.map(x => ({ k: x.id, n: x.n, p: x.price, champ: x.needs === 'champion' ? 1 : 0 })), upg: Object.fromEntries(H.CATS.map(k => [k, H.ITEMS[k].map(x => ({ n: x.n, p: x.price, t: x.tier, prop: x.prop }))])), resv }));
'''
T = json.loads(subprocess.run(['node', '-e', js, repo], capture_output=True, text=True, check=True).stdout)
s = open(src, encoding='utf-8').read()
def R(a, b, n=1):
    global s
    c = s.count(a)
    if c != n: raise SystemExit(f'anchor count {c} != {n}: {a[:90]!r}')
    s = s.replace(a, b)
R("const HOME=[{k:'shack',n:'The shack',p:0},{k:'flat',n:'The flat',p:250},{k:'villa',n:'The villa',p:1500},{k:'mansion',n:'The mansion',p:20000}];",
  "/* Career's home ladder (tc/home.js; car-s4-home). Prices from the pacing harness (wip/s4/home-ladder.md) */\n"
  f"const HOME={json.dumps(T['homes'], separators=(',', ':'))};\n"
  f"const UPG_L={json.dumps(T['upg'], separators=(',', ':'))};\n"
  f"const RESV_L={json.dumps(T['resv'], separators=(',', ':'))};const RESV=()=>RESV_L[ST.tier]!=null?RESV_L[ST.tier]:10;   /* the tour money that stays: two of the cheapest trips at your level */\n"
  "const canHome=n=>!!n&&(!n.champ||!!ST.champion)&&G.bank-RESV()>=n.p;\n"
  "const UPGIMG={board:'upg_board',cabinet:'upg_cab',lighting:'upg_board',car:'upg_kit'};   /* until Director's props atlas (dir-s4-art s4/home/art/home_props.webp) is in town_assets.json: prop ids are in UPG_L */")
R("const UPG=[['board','Board setup','Cabinet board, spotlight, proper oche',80,'dart'],['cab','Trophy cabinet','Glass case, warm lights',120,'trophy'],['kit','Kit wall','Your darts, flights and shirts on show',60,'shirt']];",
  "let UPG=[];   /* [key, next step, what you have now, price, icon, lock: '' | 'Needs the <home>' | 'max'] from Career's ladders; G.up[key] = the step you're on */\n"
  "const upgRefresh=()=>{UPG=Object.keys(UPG_L).map(key=>{const L=UPG_L[key],i=G.up[key]|0,nx=L[i+1];if(!nx)return [key,L[i].n,'The best there is',0,'','max'];return [key,nx.n,'Now: '+L[i].n,nx.p,'',nx.t>G.home?'Needs the '+HOME[nx.t].n:''];});};")
R("function homeInside(){const c=HOME[G.home];", "function homeInside(){upgRefresh();const c=HOME[G.home];")
R("else if(a==='upg'){const u=UPG.find(x=>x[0]===b.dataset.k);if(G.bank>=u[3]){G.bank-=u[3];G.up[u[0]]=1;setHud();toast(u[1]+' done');homeInside()}}",
  "else if(a==='upg'){upgRefresh();const u=UPG.find(x=>x[0]===b.dataset.k);if(u&&!u[5]&&G.bank-RESV()>=u[3]){G.bank-=u[3];const k0=u[0];G.up[k0]=(G.up[k0]|0)+1;setHud();toast(u[1]+' done');homeInside()}}")
R("G.up[u[0]]", "(u[5]==='max')")
R("([k,n,s,pr])=>", "([k,n,s,pr,ic,lk])=>")
R("G.up[k]", "(lk==='max')", 2)
R("{board:'Board',cab:'Cabinet',kit:'Kit wall'}[k]", "{board:'Board',lighting:'Lights',cabinet:'Trophies',car:'Car'}[k]")
R("im('upg_'+u[0])", "im(UPGIMG[u[0]])"); R("im('upg_'+k)", "im(UPGIMG[k])")
R("G.bank<u[3]", "(!!u[5]||G.bank-RESV()<u[3])", 2)
R("`$${u[3]-G.bank} more for the ${u[1].toLowerCase()}`", "(u[5]&&u[5]!=='max'?u[5]:`$${u[3]-(G.bank-RESV())} more for the ${u[1].toLowerCase()}`)")
R("ok=G.bank>=n.p", "ok=canHome(n)")
R("ok=n&&G.bank>=n.p", "ok=canHome(n)", 2)
R("if(n&&G.bank>=n.p){G.bank-=n.p;", "if(canHome(n)){G.bank-=n.p;")
R("${G.bank-n.p<20?'Leaves less than a night’s entry ($20). Win one more first?':'Darts, trophies and upgrades come with you.'}",
  "${n.champ&&!ST.champion?'Only a World Champion lives here. Win the Worlds.':'Keeps $'+RESV()+' for your next two trips. Your darts, trophies and upgrades come with you.'}")
open(dst, 'w', encoding='utf-8').write(s)
print('patched', dst, '·', len(T['homes']), 'homes ·', ', '.join(f"{k} {len(v)} steps" for k, v in T['upg'].items()))
