t=open('tpl.html').read();a=open('assets.json').read();c=open('circuit.js').read()
open('index.html','w').write(t.replace('__ASSETS__',a).replace('__CIRCUIT__',c.replace('</script','<\\/script')))
