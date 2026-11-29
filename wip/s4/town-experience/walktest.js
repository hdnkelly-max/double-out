// node flow.js <dir> <outprefix>   : drive the town UI through every state, screenshot each
const {chromium}=require('playwright');const http=require('http'),fs=require('fs'),path=require('path');
const dir=path.resolve(process.argv[2]),out=process.argv[3];const T3='/home/claude/s3bind/node_modules/three/build/three.min.js';
(async()=>{const srv=http.createServer((q,r)=>{let u=decodeURIComponent(q.url.split('?')[0]);if(u=='/')u='/index.html';fs.readFile(path.join(dir,u),(e,d)=>{if(e){r.writeHead(404);r.end();return}r.writeHead(200,{'content-type':u.endsWith('.html')?'text/html':u.endsWith('.webp')?'image/webp':'application/octet-stream'});r.end(d)})}).listen(0);
const PORT=srv.address().port;const b=await chromium.launch({args:['--use-gl=swiftshader','--ignore-gpu-blocklist']});
const ctx=await b.newContext({viewport:{width:+(process.env.W||390),height:844},deviceScaleFactor:2,hasTouch:true,isMobile:true});const p=await ctx.newPage();const errs=[];
p.on('pageerror',e=>errs.push(e.message));
await p.route(/fonts\.googleapis\.com/,r=>r.fulfill({contentType:'text/css',body:[['Barlow Condensed','normal',800,'barlow-condensed-latin-800-normal'],['Barlow Condensed','italic',800,'barlow-condensed-latin-800-italic'],['Inter','normal',600,'inter-latin-600-normal'],['Inter','normal',700,'inter-latin-700-normal'],['Inter','normal',800,'inter-latin-700-normal']].map(([f,s,w,n])=>`@font-face{font-family:'${f}';font-style:${s};font-weight:${w};src:url(http://127.0.0.1:${PORT}/fonts/${n}.woff2)}`).join('')}));
await p.route(/fonts\.gstatic/,r=>r.abort());await p.route(/three\.min\.js/,r=>r.fulfill({path:T3,contentType:'application/javascript'}));
// node walktest.js town2 : 50 random screen taps + 50 random world spots + every door, per config; the player must always arrive
const CFG=[['week3 morning','&tod=morning'],['week3 golden','&tod=golden'],['week3 night','&tod=night'],['week7 traffic','&week=7'],['first night back','&back=1']];
let fails=0,total=0;const rep=[];
for(const [name,q] of CFG){await p.goto(`http://127.0.0.1:${PORT}/index.html?fixed=1${q}`);await p.waitForFunction(()=>window.TOWN&&window.TOWN.PERF.log.length>1&&window.TOWN_NAV,null,{timeout:60000});await p.waitForTimeout(500);
  await p.evaluate(()=>{const b=document.getElementById('back');if(b)b.querySelector('[data-a=intotown]').click();const h=document.getElementById('hint');});
  const r=await p.evaluate(async()=>{const N=window.TOWN_NAV,P=window.TOWN.PLACES;let seed=11;const rnd=()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296};
    const out={n:0,fail:[],maxStall:0,maxT:0,inSolid:0,carWaits:0};
    const walk=(label)=>{let t=0,stall=0,last=N.state().pos;const max=30;
      while(N.state().path&&t<max){N.sim(.25);t+=.25;const s=N.state();const mv=Math.hypot(s.pos.x-last.x,s.pos.z-last.z);
        if(mv<.05&&s.path){stall+=.25}else stall=0;out.maxStall=Math.max(out.maxStall,stall);last=s.pos;if(N.blocked(s.pos.x,s.pos.z)&&!s.glide)out.inSolid++}
      for(let w=0;w<12&&!N.state().path;w++){const s1=N.state();if(!s1.end||Math.hypot(s1.pos.x-s1.end.x,s1.pos.z-s1.end.z)<=.2)break;N.sim(.25);t+=.25;while(N.state().path&&t<max){N.sim(.25);t+=.25}}
      const s=N.state();out.n++;out.maxT=Math.max(out.maxT,t);const d=s.end?Math.hypot(s.pos.x-s.end.x,s.pos.z-s.end.z):0;
      if(s.path||d>.2||stall>.5)out.fail.push(label+` path=${s.path} d=${d.toFixed(2)} t=${t} stall=${stall}`)};
    // 1) random screen taps, the way a thumb does it (through the real tap handler)
    const cv=window.TOWN.R.domElement;
    for(let k=0;k<50;k++){const x=8+rnd()*(innerWidth-16),y=130+rnd()*(innerHeight-260);const o={clientX:x,clientY:y,bubbles:true,pointerId:1};
      cv.dispatchEvent(new PointerEvent('pointerdown',o));cv.dispatchEvent(new PointerEvent('pointerup',o));if(!N.state().path)continue;walk('screen '+x.toFixed(0)+','+y.toFixed(0))}
    // 2) random world spots anywhere on the map, including inside buildings and cars
    for(let k=0;k<50;k++){const x=-14.5+rnd()*29,z=-26+rnd()*38.6;N.tapWorld(x,z);walk(`world ${x.toFixed(1)},${z.toFixed(1)}`)}
    // 3) every door, from wherever you are, twice round
    for(let r=0;r<2;r++)for(const k in P){const pl=P[k];N.setGoal([...(pl.via||[]),pl.trig],k);walk('door '+k);const s=N.state();if(Math.hypot(s.pos.x-pl.trig.x,s.pos.z-pl.trig.z)>1.25)out.fail.push('door '+k+' not at the door')}
    return out});
  total+=r.n;fails+=r.fail.length;rep.push(`${name}: ${r.n} walks, ${r.fail.length} fails, longest walk ${r.maxT}s, longest stall ${r.maxStall}s, in-solid samples ${r.inSolid}`+(r.fail.length?'\n   '+r.fail.slice(0,6).join('\n   '):''));}
// 4) real time, with traffic, a walk across the road in front of a car: the car must stop, the player must not wait
await p.goto(`http://127.0.0.1:${PORT}/index.html?fixed=1&week=7`);await p.waitForFunction(()=>window.TOWN_NAV&&window.TOWN.PERF.log.length>1,null,{timeout:60000});
const cross=await p.evaluate(()=>{const N=window.TOWN_NAV,pl=window.TOWN.player,R=[];
  for(const [dir,cz] of [[-1,9],[1,-9],[-1,5],[1,-5]]){const c=N.TRAFFIC.find(t=>t.dir===dir)||N.TRAFFIC[0];N.TRAFFIC.forEach(t=>{t.z=t===c?cz:(t.dir>0?-26:13);t.v=t.vmax});
    pl.position.set(-4.6,0,0);N.tapWorld(4.6,0);let t=0,minGap=1e9,minV=9,hit=0;
    while(N.state().path&&t<15){N.sim(.05);t+=.05;const gx=Math.abs(c.x-pl.position.x),gz=Math.abs(c.z-pl.position.z);if(gx<1.1)minGap=Math.min(minGap,gz);if(gx<.95&&gz<2.1)hit++;minV=Math.min(minV,c.v)}
    R.push({car:dir>0?'up the road':'down the road',startGap:Math.abs(cz),arrived:!N.state().path,secs:+t.toFixed(2),closestInLane:+minGap.toFixed(2),overlap:hit,carMinSpeed:+minV.toFixed(2)})}
  return R});
console.log(rep.join('\n'));console.log('ROAD CROSSING in front of a car:',JSON.stringify(cross));
console.log(`TOTAL ${total} walks, ${fails} fails`);console.log('ERRORS',JSON.stringify(errs.slice(0,5)));await b.close();srv.close()})();
