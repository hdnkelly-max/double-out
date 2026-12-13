// charcons contact sheet + measurements: NODE_PATH=<playwright> node tools/charcons-sheet.js <outdir> <tag> [query]  (run from the repo root after tests/setup.sh)
// Renders every Tripo model (hayden = the reference first) in its bind pose, one fixed camera, one fixed light rig, 390x844 page, software GL. Offline: supabase and CDNs are blocked.
const {chromium}=require('playwright');const path=require('path'),http=require('http'),fs=require('fs');
const root=path.resolve(__dirname,'..');const MT={'.html':'text/html','.js':'text/javascript','.json':'application/json','.glb':'model/gltf-binary','.webp':'image/webp','.png':'image/png','.css':'text/css'};
const OUT=process.argv[2]||'/tmp/ccs',TAG=process.argv[3]||'x',Q=process.argv[4]||'';fs.mkdirSync(OUT,{recursive:true});
const srv=http.createServer((q,s)=>{const f=path.join(root,decodeURIComponent(q.url.split('?')[0]==='/'?'/index.html':q.url.split('?')[0]));fs.readFile(f,(e,d)=>{if(e){s.writeHead(404);s.end();return;}s.writeHead(200,{'Content-Type':MT[path.extname(f)]||'application/octet-stream'});s.end(d);});});
(async()=>{await new Promise(r=>srv.listen(0,r));const port=srv.address().port;
 const b=await chromium.launch({args:['--use-gl=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
 const p=await b.newPage({viewport:{width:390,height:844}});const errs=[];p.on('pageerror',e=>errs.push(e.message));
 await p.addInitScript(()=>{window.TOPS_DEBUGHOOKS=true;try{localStorage.setItem('tops_s3_welcome','1');localStorage.setItem('tops_s3_firstnight','1');}catch(e){}});
 await p.route(/jsdelivr|supabase\.co|googleapis|gstatic/,r=>r.abort());
 await p.goto(`http://localhost:${port}/index.html?s3=1&s4=1${Q?'&'+Q:''}`);
 await p.waitForFunction(()=>window.TOPS_LOADCHAR&&window.TOPS_DBG&&TOPS_DBG.rigOf&&window.TOPS_CASTG_INFO,null,{timeout:240000});
 const only=(process.env.KEYS||'').split(',').filter(Boolean);const keys=await p.evaluate(only=>{const k=Object.keys(window.TOPS_CASTG_INFO.tbl);return only.length?['hayden'].concat(only):['hayden','tdavid','tlee','tgene','tmatt','taroha','tgraham','ttane','tpriya'].concat(k);},only);
 await p.evaluate(ks=>ks.forEach(k=>TOPS_LOADCHAR(k)),keys);
 await p.waitForFunction(ks=>ks.every(k=>TOPS_DBG.rigOf(k)),keys,{timeout:400000});
 const res=await p.evaluate(async(keys)=>{const T=THREE;const TW=200,TH=420,COLS=6,ROWS=Math.ceil(keys.length/COLS);
  const mk=(lightK,lit)=>{const sheet=document.createElement('canvas');sheet.width=TW*COLS;sheet.height=TH*ROWS;const sx=sheet.getContext('2d');sx.fillStyle='#223';sx.fillRect(0,0,sheet.width,sheet.height);return {sheet,sx};};
  const out={};const rr=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true});rr.setSize(TW,TH);rr.setPixelRatio(1);if(T.sRGBEncoding)rr.outputEncoding=T.sRGBEncoding;
  const sc=new T.Scene();sc.background=new T.Color(0x2a3040);sc.add(new T.HemisphereLight(0xffffff,0x555566,1));const dl=new T.DirectionalLight(0xffffff,1.0);dl.position.set(1.5,3,3);sc.add(dl);const L=new T.AmbientLight(0xffffff,.0);sc.add(L);
  const cam=new T.OrthographicCamera(-1.05*TW/TH,1.05*TW/TH,1.05,-1.05,.1,20);cam.position.set(0,.95,-5);cam.lookAt(0,.95,0);cam.updateProjectionMatrix();
  const cam2=cam.clone();// head and shoulders close-up
  const stats={};
  function patch(ctx,x,y,w,h){const d=ctx.getImageData(x,y,w,h).data;let r=0,g=0,b=0,n=d.length/4;for(let i=0;i<d.length;i+=4){r+=d[i];g+=d[i+1];b+=d[i+2];}return [r/n,g/n,b/n].map(v=>+v.toFixed(1));}
  const modes={neutral:{hemi:1,dir:1,lit:0},venue:{hemi:1.5,dir:1.6,lit:.3}};
  for(const mode in modes){const M=modes[mode];const {sheet,sx}=mk();const {sheet:sheet2,sx:sx2}=mk();sc.children[0].intensity=M.hemi;dl.intensity=M.dir;
   keys.forEach((k,i)=>{const base=TOPS_DBG.rigOf(k);base.position.set(0,0,0);base.rotation.set(0,0,0);base.updateMatrixWorld(true);
    // emissive lift as the game applies it (trLitApply: emissive white * emissiveMap=map * intensity), on temporary clones
    const saved=[];base.traverse(o=>{if(o.isMesh&&o.material){saved.push([o,o.material]);const one=m=>{if(!m||!m.map||!m.emissive)return m;const c=m.clone();c.emissive.setRGB(1,1,1);c.emissiveMap=c.map;c.emissiveIntensity=M.lit*(window.TOPS_CC?TOPS_CC.lit(k):1);c.needsUpdate=true;return c;};o.material=Array.isArray(o.material)?o.material.map(one):one(o.material);}});
    sc.add(base);
    const cx=(i%COLS)*TW,cy=Math.floor(i/COLS)*TH;
    rr.render(sc,cam);sx.drawImage(rr.domElement,cx,cy);sx.fillStyle='#fff';sx.font='13px sans-serif';sx.fillText(k,cx+6,cy+TH-8);
    // close-up: head and torso
    const hd=base.getObjectByName(k+'_Head');const hp=hd?hd.getWorldPosition(new T.Vector3()):new T.Vector3(0,1.6,0);
    cam2.left=-.3;cam2.right=.3;cam2.top=.63;cam2.bottom=-.63;cam2.position.set(0,hp.y-.35,-5);cam2.lookAt(0,hp.y-.35,0);cam2.updateProjectionMatrix();
    rr.render(sc,cam2);sx2.drawImage(rr.domElement,cx,cy);sx2.fillStyle='#fff';sx2.font='13px sans-serif';sx2.fillText(k,cx+6,cy+TH-8);
    if(mode==='neutral'){/* chest and face patches from the full-body tile */const full=sx.getImageData(cx,cy,TW,TH);void full;}
    base.traverse(o=>{});sc.remove(base);saved.forEach(([o,m])=>{o.material=m;});});
   out[mode+'_full']=sheet.toDataURL('image/png');out[mode+'_head']=sheet2.toDataURL('image/png');}
  // measurements (world space, metres) from the bones and meshes as the game builds them
  const bn=(base,k,n)=>base.getObjectByName(k+'_'+n);const wp=o=>o?o.getWorldPosition(new T.Vector3()):null;const dist=(a,b)=>a&&b?+a.distanceTo(b).toFixed(4):null;
  keys.forEach(k=>{const base=TOPS_DBG.rigOf(k);base.updateMatrixWorld(true);const box=new T.Box3().setFromObject(base);const P=n=>wp(bn(base,k,n));
   const m={height:+(box.max.y-box.min.y).toFixed(4),rootScale:+(base.children[0]?base.children[0].scale.x:0).toFixed(5)};
   const hips=P('Hips'),neck=P('Neck'),head=P('Head'),top=P('HeadTop_End'),LA=P('LeftArm'),RA=P('RightArm'),LF=P('LeftForeArm'),LH=P('LeftHand'),LM1=P('LeftHandMiddle1'),LM3=P('LeftHandMiddle3'),LUL=P('LeftUpLeg'),RUL=P('RightUpLeg'),LFt=P('LeftFoot'),LLeg=P('LeftLeg'),Sp2=P('Spine2');
   m.shoulderW=dist(LA,RA);m.hipW=dist(LUL,RUL);m.upperArm=dist(LA,LF);m.foreArm=dist(LF,LH);m.arm=m.upperArm&&m.foreArm?+(m.upperArm+m.foreArm).toFixed(4):null;m.handLen=dist(LH,LM3);m.palm=dist(LH,LM1);m.leg=LUL&&LLeg&&LFt?+(dist(LUL,LLeg)+dist(LLeg,LFt)).toFixed(4):null;m.torso=dist(hips,neck);m.neckHead=dist(neck,head);m.headTop=dist(head,top);m.hipsY=hips?+hips.y.toFixed(4):null;m.headY=head?+head.y.toFixed(4):null;m.topY=top?+top.y.toFixed(4):null;
   // head mesh extent: vertices above the neck bone, from the Head mesh when named, else all vertices above neck y
   let hw=0,hh=0;{const ny=neck?neck.y:1.4;let minx=1e9,maxx=-1e9,maxy=-1e9,miny=1e9;const v=new T.Vector3();base.traverse(o=>{if(!o.isMesh||!o.geometry||!o.geometry.attributes.position)return;if(/hair|lash|brow|shirt|top|cloth|bottom|shoe|teeth|tongue/i.test((o.name||'')+(o.material&&o.material.name||'')))return;const pa=o.geometry.attributes.position;for(let i=0;i<pa.count;i+=3){v.fromBufferAttribute(pa,i).applyMatrix4(o.matrixWorld);if(v.y<ny+.02)continue;if(Math.abs(v.x)>.35)continue;if(v.x<minx)minx=v.x;if(v.x>maxx)maxx=v.x;if(v.y>maxy)maxy=v.y;if(v.y<miny)miny=v.y;}});hw=+(maxx-minx).toFixed(4);hh=+(maxy-miny).toFixed(4);}
   m.headW=hw;m.headH=hh;
   m.mats=[];base.traverse(o=>{if(!o.isMesh)return;(Array.isArray(o.material)?o.material:[o.material]).forEach(mt=>{let avg=null;if(mt.map&&mt.map.image&&mt.map.image.width){try{const c=document.createElement('canvas');c.width=c.height=16;const x=c.getContext('2d');x.drawImage(mt.map.image,0,0,16,16);const d=x.getImageData(0,0,16,16).data;let r=0,g=0,bb=0;for(let i=0;i<d.length;i+=4){r+=d[i];g+=d[i+1];bb+=d[i+2];}avg=[r,g,bb].map(v=>Math.round(v/256));}catch(e){}}m.mats.push({mesh:o.name,mat:mt.name,col:mt.color?mt.color.getHexString():null,rough:mt.roughness,metal:mt.metalness,emi:mt.emissive?mt.emissive.getHexString():null,emiI:mt.emissiveIntensity,spec:mt.specularIntensity,env:mt.envMapIntensity,map:mt.map&&mt.map.image?mt.map.image.width+'x'+mt.map.image.height:null,mapAvg:avg});});});
   stats[k]=m;});
  out.stats=stats;return out;},keys);
 for(const mode of ['neutral','venue'])for(const v of ['full','head'])fs.writeFileSync(`${OUT}/${TAG}_${mode}_${v}.png`,Buffer.from(res[mode+'_'+v].split(',')[1],'base64'));
 fs.writeFileSync(`${OUT}/${TAG}_stats.json`,JSON.stringify(res.stats,null,1));
 console.log('keys',keys.length,'errs',errs.slice(0,3));await b.close();srv.close();})().catch(e=>{console.error(e);process.exit(1);});
