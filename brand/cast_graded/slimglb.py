import json,struct,io,sys
from PIL import Image
def slim(src,dst,sizes,quals):
    d=open(src,'rb').read()
    l=struct.unpack('<I',d[12:16])[0];j=json.loads(d[20:20+l]);b=d[20+l+8:]
    bvs=j['bufferViews'];imgbv={im['bufferView'] for im in j['images']}
    chunks=[];off=0;new=[]
    for i,bv in enumerate(bvs):
        raw=b[bv['byteOffset']:bv['byteOffset']+bv['byteLength']]
        if i in imgbv:
            k=[n for n,im in enumerate(j['images']) if im['bufferView']==i][0]
            I=Image.open(io.BytesIO(raw)).convert('RGB')
            if sizes[k]!=I.size[0]: I=I.resize((sizes[k],)*2,Image.LANCZOS)
            o=io.BytesIO();I.save(o,'JPEG',quality=quals[k],optimize=True,progressive=False,subsampling=0 if k==0 else 2);raw=o.getvalue()
        pad=(-len(raw))%4
        nb=dict(bv);nb['byteOffset']=off;nb['byteLength']=len(raw);new.append(nb)
        chunks.append(raw+b'\0'*pad);off+=len(raw)+pad
    j['bufferViews']=new;j['buffers'][0]['byteLength']=off
    js=json.dumps(j,separators=(',',':')).encode();js+=b' '*((-len(js))%4)
    bin_=b''.join(chunks)
    out=struct.pack('<III',0x46546C67,2,12+8+len(js)+8+len(bin_))+struct.pack('<II',len(js),0x4E4F534A)+js+struct.pack('<II',len(bin_),0x004E4942)+bin_
    open(dst,'wb').write(out);return len(out)
if __name__=='__main__':
    src=sys.argv[1]
    for name,s,q in [('a',[1024,2048,1024],[85,86,80]),('b',[1024,1536,1024],[85,88,80]),('c',[1024,2048,512],[82,84,75])]:
        print(name,slim(src,f'm_{name}.glb',s,q))
