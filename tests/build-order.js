// Pure node, no browser: build.js keeps its module lists one module per line (so two branches adding different modules merge clean)
// and the page0 list has no duplicates. Usage: node tests/build-order.js
const fs=require('fs'),path=require('path');
const src=fs.readFileSync(path.join(__dirname,'..','build.js'),'utf8').split('\n');
let bad=0;const fail=m=>{console.error('FAIL: '+m);bad++;};
for(const name of ['page0','s4bg']){
  const i=src.findIndex(l=>l.startsWith('const '+name+'Mods=['));
  if(i<0){fail(name+'Mods list not found');continue;}
  const j=src.findIndex((l,k)=>k>i&&l.startsWith('];'));
  if(j<0){fail(name+'Mods list not closed');continue;}
  if(!src.slice(j+1,j+2).join('').startsWith('const '+name+'='+name+"Mods.join('')"))fail(name+": missing const "+name+"="+name+"Mods.join('') after the list");
  const ents=src.slice(i+1,j).map(l=>l.replace(/,\s*$/,'').trim()).filter(l=>l&&!l.startsWith('/*')&&!l.startsWith('//'));
  src.slice(i+1,j).forEach((l,k)=>{const t=l.trim();if(!t||t.startsWith('//')||t.startsWith('/*'))return;
    if(!/^(\(headHasLoader\?'':s4lh\)|[A-Za-z_$][\w$]*),?$/.test(t))fail(name+' list line '+(i+2+k)+' is not one plain module: '+t.slice(0,60));});
  if(name==='page0'){const seen=new Set();for(const e of ents){if(seen.has(e))fail('duplicate module in page0: '+e);seen.add(e);}
    if(ents.length<20)fail('page0 list looks too short ('+ents.length+')');}
  console.log(name+': '+ents.length+' modules, one per line');
}
if(bad){process.exit(1);}console.log('build-order ok');
