const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:+process.argv[4]||390,height:+process.argv[5]||844},deviceScaleFactor:2});
await p.route('**/*',r=>r.request().url().startsWith('file:')?r.continue():r.abort());
await p.goto('file://'+process.cwd()+'/'+process.argv[2]);await p.waitForTimeout(800);await p.screenshot({path:process.argv[3]});await b.close()})();
