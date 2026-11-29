# writes bug_local.html (local @font-face for screenshots) and bug_pub.html (Google Fonts link for the artifact)
import os
F=[('Cabin Sketch','cabin-sketch',[400,700]),('Doto','doto',[700]),('Barlow Condensed','barlow-condensed',[500,600,700]),('Teko','teko',[500,600]),('Bebas Neue','bebas-neue',[400]),('Cinzel','cinzel',[600]),('Inter','inter',[400,500,600,700,800]),('Patrick Hand','patrick-hand',[400])]
src=open('bug2.html').read()
loc='<style>'+''.join(f"@font-face{{font-family:'{n}';font-weight:{w};src:url(fonts/node_modules/@fontsource/{k}/files/{k}-latin-{w}-normal.woff2)}}" for n,k,ws in F for w in ws)+'</style>'
for n,k,ws in F:
  for w in ws: assert os.path.exists(f'fonts/node_modules/@fontsource/{k}/files/{k}-latin-{w}-normal.woff2'),(k,w)
open('bug2_local.html','w').write(src.replace('<!--FONTS-->',loc))
g='<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin><link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Barlow+Condensed:wght@500;600;700&family=Bebas+Neue&family=Cabin+Sketch:wght@400;700&family=Cinzel:wght@600&family=Doto:wght@700&family=Inter:wght@400;500;600;700;800&family=Patrick+Hand&family=Teko:wght@500;600&display=swap">'
open('bug2_pub.html','w').write(src.replace('<!--FONTS-->',g))
