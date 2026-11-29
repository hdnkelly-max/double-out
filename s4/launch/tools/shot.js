const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();const p=await b.newPage();await p.goto('file://'+process.cwd()+'/launch.html');await p.waitForTimeout(800);
for(const id of ['title','titleP','chat','sq']){await p.locator('#'+id).screenshot({path:id+'.png'});}await b.close();})();
