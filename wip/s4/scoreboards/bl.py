import json
t=open('live_tpl.html').read();a=json.load(open('assets.json'))
f=open('formats.js').read();b=open('boards.js').read()
open('live.html','w').write(t.replace('__ASSETS__',json.dumps(a)).replace('__FORMATS__',f).replace('__BOARDS__',b))
