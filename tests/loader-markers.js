// Load-progress markers: build.js must succeed at any page size, and game4.js must not carry its own stale TOPS_LOAD.part('parse',..) literal.
// Plain src (7a044316 literal) fails at some sizes; the check pads game4.js by 13 different amounts and builds each in a scratch copy.
// usage: node tests/loader-markers.js
const fs=require('fs'),path=require('path'),cp=require('child_process'),os=require('os');
const root=path.resolve(__dirname,'..'),fail=[];
const g=fs.readFileSync(path.join(root,'game4.js'),'utf8');
if(/<\/script><script>window\.TOPS_LOAD&&TOPS_LOAD\.part\('parse'/.test(g))fail.push('game4.js still carries a hand-written TOPS_LOAD.part(parse) literal');
const tmp=fs.mkdtempSync(path.join(os.tmpdir(),'ldm-'));
const keep=n=>!['node_modules','.git','assets','img','index.html','wip'].includes(n);
for(const n of fs.readdirSync(root).filter(keep)){cp.execSync(`cp -r ${JSON.stringify(path.join(root,n))} ${JSON.stringify(tmp)}/`);}
for(const n of ['assets','node_modules','img'])if(fs.existsSync(path.join(root,n)))fs.symlinkSync(path.join(root,n),path.join(tmp,n));
const pads=[];for(let k=0;k<26;k++)pads.push(k*17391+(k*k*131)%977);let bad=0;
for(const k of pads){fs.writeFileSync(path.join(tmp,'game4.js'),g+'\n//'+'x'.repeat(k)+'\n');
 try{cp.execSync('node build.js',{cwd:tmp,stdio:'pipe',timeout:120000,env:Object.assign({},process.env,{TOPS_SPLIT:k===0?'':'0'})});/* 24 Dec: pad 0 also builds the split page (hashed files); its own marks are checked by tests/look-split.js */if(k===0||k===pads[pads.length-1]){const h=fs.readFileSync(path.join(tmp,'index.html'),'utf8'),vm=require('vm');const re=/<script(?![^>]*\bsrc=)[^>]*>([\s\S]*?)<\/script>/g;let m,i=0;while((m=re.exec(h))){i++;if(!m[1].trim())continue;try{new vm.Script(m[1]);}catch(e){fail.push('pad '+k+': inline script #'+i+' does not parse: '+e.message);break;}}}}catch(e){bad++;fail.push('build failed at pad '+k+': '+String(e.stderr||e.message).split('\n').find(l=>/build:/.test(l)||l.trim())||'');}}
console.log(JSON.stringify({sizes:pads.length,failed:bad}));
cp.execSync(`rm -rf ${JSON.stringify(tmp)}`);
if(fail.length){console.log('loader-markers: FAIL\n'+fail.slice(0,5).join('\n'));process.exit(1);}console.log('loader-markers: PASS');
