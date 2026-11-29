t=open('tpl.html').read();a=open('assets.json').read();open('index.html','w').write(t.replace('__ASSETS__',a))
