const {chromium}=require('playwright');const path=require('path');
const L=[
 {k:'pub',plate:'walkon_pub.jpg',rim:'255,160,80',ev:'Kauri Arms · Friday Pairs',rd:'Round 1',n1:'Hayden',n2:'Bazza',lv1:'Pub',lv2:'Pub',a1:'41',a2:'44',f1:'WLW',f2:'LLW',sl:'Loser shouts the jug.',on:'Bazza Te Rangi',fmt:'501 · best of 3 legs'},
 {k:'opens',plate:'walkon_regional.jpg',rim:'64,214,204',ev:'The Arena · Northland Open',rd:'Group stage',n1:'Hayden',n2:'Lance',lv1:'Opens',lv2:'Opens',a1:'61',a2:'68',f1:'WWL',f2:'LWW',sl:'Mind the step, bro.',on:'Lance Odgers',fmt:'501 · best of 5 legs'},
 {k:'palace',plate:'walkway_palace.jpg',rim:'255,184,60',ev:'The Palace · World Championship',rd:'Final',n1:'Hayden',n2:'Lance',lv1:'Palace',lv2:'Palace',a1:'97',a2:'99',f1:'WWW',f2:'WWL',sl:'Enjoy the walk-on. It’s the last good bit.',on:'Lance Odgers',fmt:'501 · first to 7 sets'}];
(async()=>{const b=await chromium.launch();const W=+(process.argv[2]||390),H=+(process.argv[3]||844);
 const c=await b.newContext({viewport:{width:W,height:H},deviceScaleFactor:2});const p=await c.newPage();
 for(const d of L){d.me='me_'+d.k+'.png';d.op='op_'+d.k+'.png';
  await p.goto('file://'+path.resolve('faceoff.html')+'?k='+d.k+'&w='+W+'#'+encodeURIComponent(JSON.stringify(d)));
  await p.evaluate(()=>document.fonts.ready);await p.waitForTimeout(300);
  await p.evaluate(([w,h])=>{const e=document.getElementById('ph');e.style.width=w+'px';e.style.height=h+'px'},[W,H]);
  await p.screenshot({path:`fo_${d.k}_${W}.png`});}
 await b.close()})();
