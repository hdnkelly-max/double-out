#!/usr/bin/env python3
"""Regenerates the data block of tc/cards4.js from Director's card manifest (wip/s4/s4-cards.json, a copy of dir-s4-art s4/cards/s4-cards.json).
usage: python3 tools/cards4-gen.py [manifest]   (repo root). Then copy new art: s4/cards/art/<id>.webp -> s3/assets/cards/art/<id>.webp (+ s3/manifest.json, s3/have.json)."""
import json, re, sys
d = json.load(open(sys.argv[1] if len(sys.argv) > 1 else 'wip/s4/s4-cards.json'))
FL = json.load(open('wip/s4/s4-cards-flavour.json'))
slug = lambda t: re.sub(r'[^a-z0-9]+', '', t.lower().replace('ū', 'u').replace('ī', 'i'))
COLORS = {'tinnie': '#B9BEC4', 'tui': '#1E3A4C', 'goldengurnard': '#D9A520'}; cos = {}
def cosid(r):
    if not r: return None
    kind, name = r.split(':', 1) if ':' in r else ('title', r)
    if kind == 'deco': return None
    k0 = {'title': 'title_', 'flight': 'flight_', 'walkon': 'walk_', 'celebration': 'cel_'}.get(kind, '') + slug(name)
    if k0 in cos: raise SystemExit('two rewards make the same cosmetic id: ' + k0)
    if kind == 'title': k = 'title_' + slug(name); cos[k] = {'slot': 'title', 'n': name, 'kind': 'title'}
    elif kind == 'flight': k = 'flight_' + slug(name); cos[k] = {'slot': 'flight', 'n': name + ' flights', 'kind': 'kit', 'flight': COLORS.get(slug(name), '#9AA7A5')}
    elif kind == 'walkon': k = 'walk_' + slug(name); cos[k] = {'slot': 'walkon', 'n': name + ' walk-on', 'kind': 'cel'}
    elif kind == 'celebration': k = 'cel_' + slug(name); cos[k] = {'slot': 'win', 'n': name, 'kind': 'cel'}
    else: raise SystemExit('unknown reward kind ' + kind)
    return k
sets, rows = [], []
seen_ids, seen_no = set(), set()
for s in d['sets']:
    r = s.get('reward')
    sets.append({'id': 's4_' + s['id'], 'name': s['name'], 'reward': cosid(r), 'house': 'wd_setcard' if r and r.startswith('deco:') else None, 'hold': bool(s.get('hold'))})
    for c in s['cards']:
        if not re.fullmatch(r'[a-z0-9_]+\.webp', c['art']): raise SystemExit('bad art file name: ' + c['art'])
        if c['art'][:-5] in seen_ids or c['no'] in seen_no: raise SystemExit('duplicate card: %s / %s' % (c['art'], c['no']))
        seen_ids.add(c['art'][:-5]); seen_no.add(c['no'])
        rows.append([c['art'][:-5], c['no'], c['name'], 's4_' + s['id'], c['rarity'], cosid(c.get('reward')), FL.get(str(c['no'])), bool(c.get('hold'))])
src = open('tc/cards4.js').read()
for name, val in (('SETS4', sets), ('ROWS', rows), ('COS4', cos)):
    src = re.sub(r'(  const ' + name + r' = ).*?(;\n)', lambda m: m.group(1) + json.dumps(val, ensure_ascii=False) + m.group(2), src, count=1, flags=re.S)
open('tc/cards4.js', 'w').write(src); print('cards4: %d sets, %d cards, %d cosmetics' % (len(sets), len(rows), len(cos)))
