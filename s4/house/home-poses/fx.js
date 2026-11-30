// Face-off figure renders from the real game (Director mock; Engine wires V.faceOffShot from the spec)
const {chromium,devices}=require('playwright');const path=require('path');const fs=require('fs');
const dir=path.resolve(process.argv[2]);const out=path.resolve(process.argv[3]);const jobs=JSON.parse(fs.readFileSync(process.argv[4],'utf8'));
(async()=>{const b=await chromium.launch({args:['--use-gl=swiftshader','--ignore-gpu-blocklist','--allow-file-access-from-files']});
 const ctx=await b.newContext({viewport:{width:390,height:844},deviceScaleFactor:1,isMobile:true,hasTouch:true,userAgent:devices['iPhone 13'].userAgent});
 const p=await ctx.newPage();await p.route(/jsdelivr|googleapis|gstatic|supabase\.co/,r=>r.abort());const pe=[];p.on('pageerror',e=>pe.push(e.message));
 await p.addInitScript(()=>{try{localStorage.setItem('tops_rebrand','1');localStorage.setItem('tops_s4','1');}catch(e){}});
 await p.goto('http://127.0.0.1:8765/index.html?s4=1');
 await p.waitForFunction(()=>window.__FOX&&typeof V!=='undefined'&&V._qa&&V._qa.rigReady&&V._qa.rigReady(),null,{timeout:300000});
 for(let i=0;i<60;i++){const busy=await p.evaluate(()=>{try{const r=TOPS_RIGS();return !!((r.wait&&r.wait.length)||r.loading);}catch(e){return false;}});if(!busy)break;await p.waitForTimeout(250);}
 await p.waitForTimeout(1500);
 for(const j of jobs){
  const url=await p.evaluate(async(j)=>{const X=window.__FOX,T=X.T;
   if(j.vlook){try{save.vlook=j.vlook;}catch(e){}}
   const look=j.look||X.lookFor(j.name);let fig=X.mk(look,j.name,j.tier|0);
   for(let i=0;i<20&&fig&&fig.userData&&fig.userData.stand;i++){X.dispose(fig);await new Promise(r=>setTimeout(r,300));fig=X.mk(look,j.name,j.tier|0);}
   if(!fig||!fig.userData.rigged)return 'ERR norig';
   fig.position.set(0,0,0);fig.rotation.set(0,j.match?-(j.turn||0):Math.PI+(j.turn||0),0);X.stance(fig);X.pScene.add(fig);fig.updateMatrixWorld(true);
   // pose: the ceremony's aimBone on the arms, in the figure's own frame [S (its left), U, F (to camera)]
   const B=fig.userData.B;const P={
    fold:{r:[[-.12,-.62,.78],[.97,.2,.12]],l:[[.12,-.6,.79],[-.97,.26,.05]]},
    point:{r:[[-.25,.1,.97],[-.1,.15,.98]],l:[[.35,-.85,.25],[.2,-.6,.75]]},
    fists:{r:[[-.32,-.55,.77],[-.08,.72,.69]],l:[[.32,-.55,.77],[.08,.72,.69]]},flex:{r:[[-.97,.05,.2],[-.05,.99,.1]],l:[[.3,-.9,.3],[.15,-.75,.65]]},pointL:{l:[[.3,.1,.95],[.15,.15,.97]],r:[[-.35,-.85,.25],[-.2,-.6,.75]]},cuppa:{r:[[-.25,-.75,.6],[-.15,.55,.82]],l:[[.2,-.97,.12],[.15,-.88,.42]]},phone:{r:[[-.22,-.8,.55],[.3,.35,.88]],l:[[.22,-.8,.55],[-.3,.35,.88]],tilt:.35},relaxed:{r:[[-.22,-.96,.15],[-.12,-.88,.45]],l:[[.22,-.96,.15],[.12,-.88,.45]]},hips:{r:[[-.62,-.72,.05],[.5,-.25,-.55]],l:[[.62,-.72,.05],[-.5,-.25,-.55]]},dart:{r:[[-.35,-.45,.8],[-.05,.85,.5]],l:[[.3,-.88,.3],[.15,-.7,.7]]}}[j.pose||'fold'];
   const aim=(bone,child,dir)=>{if(!bone||!child)return;bone.updateMatrixWorld(true);const bp=bone.getWorldPosition(new T.Vector3()),cp=child.getWorldPosition(new T.Vector3());const cur=cp.sub(bp).normalize();const dq=new T.Quaternion().setFromUnitVectors(cur,dir.clone().normalize());const wq=bone.getWorldQuaternion(new T.Quaternion()),pq=bone.parent.getWorldQuaternion(new T.Quaternion());bone.quaternion.copy(pq.invert().multiply(dq.multiply(wq)));bone.updateMatrixWorld(true);};
   if(B&&B.LeftArm&&B.RightArm&&P){const a=new T.Vector3(),c=new T.Vector3();B.LeftArm.getWorldPosition(a);(B.Spine2||B.Spine||fig).getWorldPosition(c);const S=a.sub(c);S.y=0;S.normalize();const U=new T.Vector3(0,1,0),F=new T.Vector3().crossVectors(S,U);
    const dv=v=>S.clone().multiplyScalar(v[0]).addScaledVector(U,v[1]).addScaledVector(F,v[2]);
    aim(B.RightArm,B.RightForeArm,dv(P.r[0]));aim(B.RightForeArm,B.RightHand,dv(P.r[1]));aim(B.LeftArm,B.LeftForeArm,dv(P.l[0]));aim(B.LeftForeArm,B.LeftHand,dv(P.l[1]));
    if(j.pose!=='dart'){try{const dt=fig.userData.dt;if(dt)dt.visible=false;[B.LeftHand,B.RightHand].forEach(h=>h&&h.children.forEach(c=>{if(!c.isBone&&c.visible&&(c.userData.spare||(c.type==='Group'&&c.name!=='s3part')))c.visible=false;}));}catch(e){}}}
   if(P&&P.tilt&&B&&B.Head){B.Head.rotateX(P.tilt);}
   if(j.prop&&B&&B.RightHand){const b0=new T.Box3().setFromObject(fig),hgt=b0.getSize(new T.Vector3()).y;const g=new T.Group();
    if(j.prop==='mug'){const mat=new T.MeshStandardMaterial({color:0xf2efe8,roughness:.45,emissive:0x8a8680});const c=new T.Mesh(new T.CylinderGeometry(hgt*.05,hgt*.045,hgt*.1,24),mat);g.add(c);const hd=new T.Mesh(new T.TorusGeometry(hgt*.026,hgt*.008,8,16),mat);hd.position.x=hgt*.056;g.add(hd);const tea=new T.Mesh(new T.CircleGeometry(hgt*.044,24),new T.MeshStandardMaterial({color:0x6b4126}));tea.rotation.x=-Math.PI/2;tea.position.y=hgt*.047;g.add(tea);}
    else if(j.prop==='phone'){const ph=new T.Mesh(new T.BoxGeometry(hgt*.06,hgt*.11,hgt*.01),new T.MeshStandardMaterial({color:0x15171c,roughness:.3,metalness:.4}));const sc=new T.Mesh(new T.PlaneGeometry(hgt*.062,hgt*.12),new T.MeshBasicMaterial({color:0x5a8cff}));sc.position.z=-hgt*.0055;sc.rotation.y=Math.PI;ph.add(sc);ph.rotation.x=-1.0;g.add(ph);}
    const hp=B.RightHand.getWorldPosition(new T.Vector3());fig.add(g);fig.worldToLocal(hp);g.position.copy(hp);const fw=new T.Vector3(0,0,1).applyQuaternion(fig.quaternion.clone().invert());if(j.prop==='phone'){g.position.addScaledVector(new T.Vector3(0,0,j.match?-1:-1),hgt*.07);g.position.y+=hgt*.02;g.position.x-=hgt*.05;}else{g.position.addScaledVector(new T.Vector3(0,0,j.match?-1:-1),hgt*.03);g.position.y+=hgt*.025;g.position.x+=0;}
    g.rotation.y=j.match?(j.turn||0):-(j.turn||0)-Math.PI;}
   fig.updateMatrixWorld(true);
   const box=new T.Box3().setFromObject(fig),sz=box.getSize(new T.Vector3()),ct=box.getCenter(new T.Vector3());
   const W=900,H=1500,cam=new T.PerspectiveCamera(22,W/H,.1,50);const dist=(sz.y*1.08)/(2*Math.tan(11*Math.PI/180));
   cam.position.set(ct.x,ct.y+sz.y*.02,j.match?ct.z-dist:ct.z+dist);cam.lookAt(ct.x,ct.y,ct.z);
   const R=X.renderer,rt=new T.WebGLRenderTarget(W,H,{depthBuffer:true,encoding:window.GFX_LIN?T.sRGBEncoding:T.LinearEncoding});const bg=X.pScene.background;X.pScene.background=null;
   const rc=X.pRim.color.getHex(),ri=X.pRim.intensity;if(j.match){X.pRim.color.setHex(X.RIM.hero[0]);X.pRim.intensity=X.RIM.on?X.RIM.hero[1]:0;}else{X.pRim.color.setRGB(j.rim[0]/255,j.rim[1]/255,j.rim[2]/255);X.pRim.intensity=1.1;}
   const pos0=X.pRim.position.clone();if(!j.match)X.pRim.position.set(j.rimSide*2.5,2.2,-2.2);
   const cc=R.getClearColor(new T.Color()),ca=R.getClearAlpha();R.setClearColor(0,0);const buf=new Uint8Array(W*H*4);
   const kl=new T.DirectionalLight(new T.Color(j.key[0]/255,j.key[1]/255,j.key[2]/255),0.8);kl.position.set(-j.rimSide*1.5,2.5,4);kl.target=fig;const hl=new T.HemisphereLight(0xffffff,0x303038,.45);if(!j.match){X.pScene.add(kl);X.pScene.add(hl);}X.lights(true,()=>{R.setRenderTarget(rt);R.clear();R.render(X.pScene,cam);R.readRenderTargetPixels(rt,0,0,W,H,buf);R.setRenderTarget(null);});
   R.setClearColor(cc,ca);X.pScene.background=bg;X.pRim.color.setHex(rc);X.pRim.intensity=ri;X.pRim.position.copy(pos0);X.pScene.remove(kl);X.pScene.remove(hl);X.pScene.remove(fig);X.dispose(fig);rt.dispose();
   const cv=document.createElement('canvas');cv.width=W;cv.height=H;const x=cv.getContext('2d'),id=x.createImageData(W,H);
   const g=new Uint8Array(256);for(let i=0;i<256;i++)g[i]=window.GFX_LIN?i:Math.round(Math.pow(i/255,1/2.2)*255);
   for(let y=0;y<H;y++){const s=(H-1-y)*W*4,d=y*W*4;for(let i=0;i<W*4;i+=4){id.data[d+i]=g[buf[s+i]];id.data[d+i+1]=g[buf[s+i+1]];id.data[d+i+2]=g[buf[s+i+2]];id.data[d+i+3]=buf[s+i+3];}}
   x.putImageData(id,0,0);return cv.toDataURL('image/png');},j);
  if(!url.startsWith('data:')){console.log(j.out,url);continue;}
  fs.writeFileSync(path.join(out,j.out),Buffer.from(url.split(',')[1],'base64'));console.log('ok',j.out);}
 if(pe.length)console.log('pageerrors',pe.slice(0,3));await b.close();})();
