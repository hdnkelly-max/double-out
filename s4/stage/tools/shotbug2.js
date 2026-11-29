const { chromium } = require('playwright');
(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:1260,height:900},deviceScaleFactor:2});
await p.goto('file://'+process.cwd()+'/bug2_local.html');await p.evaluate(()=>document.fonts.ready);await p.waitForTimeout(400);
await p.screenshot({path:'shots2/bug_full.png',fullPage:true});
for(const id of ['l1','l2','l3','l4','l5','l6']){await (await p.$('#c-'+id+' .stagebox')).screenshot({path:'shots2/bug_'+id+'.png'});}
for(const id of ['l1','l6']){await (await p.$('#p-'+id)).screenshot({path:'shots2/phone_'+id+'.png'});}
console.log(await p.evaluate(()=>[...document.fonts].filter(f=>f.status!='loaded').map(f=>f.family+f.weight+f.status).join(',')));await b.close();})();
