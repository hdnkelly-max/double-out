// Every card's art resolves (Producer 1 Dec, Lucky Shirt had a blank face): the S3 picture switch gives either an s3/ file that exists or the root art (assets/cards/art) or, since the 24 Dec re-shoot, the new picture (s4/look/cards), never the blank placeholder.
// node tests/card-art-resolves.js [dir] -> CARD-ART PASS / FAIL.
const {chromium}=require('playwright');const fs=require('fs'),path=require('path');(async()=>{const dir=path.resolve(process.argv[2]||path.join(__dirname,'..'));const fails=[];
const b=await chromium.launch({args:['--use-gl=swiftshader','--ignore-gpu-blocklist','--allow-file-access-from-files']});const p=await b.newPage();
await p.route(/jsdelivr|googleapis|gstatic|supabase\.co|youtube/,r=>r.abort());const pe=[];p.on('pageerror',e=>pe.push(e.message));
await p.goto('file://'+dir+'/index.html');await p.waitForFunction(()=>window.TC_DATA&&window.TOPS_S3_IMG&&TC_DATA.CARDS&&TC_DATA.CARDS.length,null,{timeout:240000});
const rows=await p.evaluate(()=>TC_DATA.CARDS.filter(c=>c.art).map(c=>[c.id,c.art,TOPS_S3_IMG(c.art)]));
const haveRoot=fs.existsSync(path.join(dir,'assets/cards/art'));let bad=[];
for(const [id,art,url] of rows){const f=String(url).split('?')[0];const ok=/^(s3\/|assets\/|s4\/look\/cards\/|s4\/look\/props\/misc\/card_back)/.test(f)&&fs.existsSync(path.join(dir,f));if(!ok&&(haveRoot||/^s3\//.test(f)))bad.push(id+' -> '+String(url).slice(0,60));}
console.log(rows.length+' cards, root art '+(haveRoot?'present':'ABSENT (root files not checked)')+', unresolved '+bad.length);
if(bad.length)fails.push('unresolved art: '+bad.join(', '));if(rows.length<100)fails.push('too few cards '+rows.length);
await b.close();console.log(fails.length?'CARD-ART FAIL\n- '+fails.join('\n- '):'CARD-ART PASS');process.exit(fails.length?1:0);})();
