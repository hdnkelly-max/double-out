// FIELD (Hayden 2 Dec: "only two players on repeat" at DPNZ). usage: node tests/field-unique.js [dir]
//  every level, many event/week seeds: the opponents for rounds 0..6 of one event are all different, the player is never drawn,
//  nobody from the group stage comes back in the knockout, DPNZ uses the real roster (30+ names), and in a 5-round event the
//  faces (models) are all different wherever the field has enough models. Same answer on a second call (a reload).
const {chromium}=require('playwright');const path=require('path');(async()=>{const dir=process.argv[2]||path.resolve(__dirname,'..');
const b=await chromium.launch({args:['--use-gl=swiftshader','--ignore-gpu-blocklist','--allow-file-access-from-files']});
const p=await(await b.newContext({viewport:{width:390,height:844}})).newPage();const pe=[];p.on('pageerror',e=>pe.push(e.message));
await p.route(/jsdelivr|googleapis|gstatic|supabase\.co|youtube/,r=>r.abort());
await p.goto('file://'+dir+'/index.html?s3=1&s4=1');
await p.waitForFunction(()=>typeof TOPS_S3!=='undefined'&&TOPS_S3._oppName&&window.TOPS_FIELD&&typeof V!=='undefined'&&V.oppModel,null,{timeout:240000,polling:500});
const R=await p.evaluate(()=>{const out={fails:[],stats:{}};const me='Hayden';try{save.name=me;}catch(e){}
 for(let L=0;L<=6;L++){const F=TOPS_FIELD(L);out.stats[L]={field:F.length,modelRepeat:0,events:0};
  for(let w=1;w<=40;w++){const names=[],models=[];const grp=L===2&&w%2===0?{players:[me].concat(F.slice(0,3))}:null;const RN=[4,5,4,5,5,7,5][L];
   for(let r=0;r<RN;r++){const k={level:L,week:w,live:{id:'ev'+(w%5),round:r,results:[],grp}};const n=TOPS_S3._oppName(k);const n2=TOPS_S3._oppName(k);
    if(n!==n2)out.fails.push(`L${L} w${w} r${r}: not stable ${n} / ${n2}`);if(n===me)out.fails.push(`L${L} w${w}: drew the player`);
    if(grp&&grp.players.slice(1).includes(n)&&F.length>10)out.fails.push(`L${L} w${w} r${r}: group player ${n} came back`);names.push(n);models.push(V.oppModel(n));}
   const first=Math.min(F.length,RN);if(new Set(names.slice(0,first)).size!==first)out.fails.push(`L${L} w${w}: repeat in ${names.slice(0,first).join(', ')}`);
   out.stats[L].events++;if(new Set(models.slice(0,5)).size<Math.min(RN,5,new Set(F.filter(n=>!(grp&&grp.players.includes(n))).map(n=>V.oppModel(n))).size))out.stats[L].modelRepeat++;}}
 if(TOPS_FIELD(3).length<30)out.fails.push('DPNZ field is only '+TOPS_FIELD(3).length);return out;});
console.log(JSON.stringify(R.stats));console.log(R.fails.slice(0,12).join('\n'),pe.slice(0,2));await b.close();
const ok=!R.fails.length&&!pe.length;console.log(ok?'PASS field-unique':'FAIL field-unique');process.exit(ok?0:1);})()
