import sys,json,struct
def info(p):
    d=open(p,'rb').read()
    l=struct.unpack('<I',d[12:16])[0]
    j=json.loads(d[20:20+l])
    tris=0
    for m in j['meshes']:
        for pr in m['primitives']:
            a=j['accessors'][pr['indices']]['count']; tris+=a//3
    sk=j.get('skins',[{}])[0]
    joints=len(sk.get('joints',[]))
    # height from POSITION accessor min/max
    ys=[]
    for m in j['meshes']:
        for pr in m['primitives']:
            a=j['accessors'][pr['attributes']['POSITION']]
            ys.append((a['min'],a['max']))
    mn=min(y[0][1] for y in ys); mx=max(y[1][1] for y in ys)
    return tris,joints,mx-mn,len(j.get('images',[]))
for p in sys.argv[1:]:
    print(p,info(p))
