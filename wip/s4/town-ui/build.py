import json
s=open('shell.html').read();A=json.load(open('assets.json'))
s=s.replace('__PARTA__',open('partA.js').read()).replace('__PARTB__',open('partB.js').read()).replace('__PARTC__',open('partC.js').read()).replace('__ASSETS__',json.dumps(A)).replace('__PUB__',A['pub'])
open('index.html','w').write(s);print(len(s)//1000,'KB')
