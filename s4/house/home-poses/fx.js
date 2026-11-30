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
    fists:{r:[[-.32,-.55,.77],[-.08,.72,.69]],l:[[.32,-.55,.77],[.08,.72,.69]]},flex:{r:[[-.97,.05,.2],[-.05,.99,.1]],l:[[.3,-.9,.3],[.15,-.75,.65]]},pointL:{l:[[.3,.1,.95],[.15,.15,.97]],r:[[-.35,-.85,.25],[-.2,-.6,.75]]},cuppa:{r:[[-.25,-.75,.6],[-.15,.55,.82]],l:[[.2,-.97,.12],[.15,-.88,.42]]},phone:{r:[[-.22,-.8,.55],[.3,.35,.88]],l:[[.22,-.8,.55],[-.3,.35,.88]],tilt:.35},relaxed:{r:[[-.22,-.96,.15],[-.12,-.88,.45]],l:[[.22,-.96,.15],[.12,-.88,.45]]},beer:{r:[[-.2,-.9,.38],[-.12,.3,.95]],l:[[.2,-.97,.1],[.14,-.9,.4]]},lean:{r:[[-.62,-.72,.05],[.5,-.25,-.55]],l:[[.22,-.96,.12],[.1,-.9,.42]],hipTilt:.09,headTilt:-.12},sit3:{r:[[-.2,-.8,.55],[.15,-.25,.95]],l:[[.24,-.8,.5],[-.05,-.35,.93]],lr:[[-.16,-.06,.99],[-.04,-1,.06]],ll:[[.18,-.06,.98],[.06,-1,.06]]},sit4:{r:[[-.24,-.8,.55],[.12,-.28,.95]],l:[[.28,-.78,.55],[-.08,-.38,.92]],lr:[[-.36,-.08,.93],[-.13,-1,.07]],ll:[[.38,-.08,.92],[.15,-1,.07]]},lean3:{r:[[-.2,-.9,.38],[-.12,.3,.95]],l:[[.3,-.93,-.12],[-.42,-.8,.3]],hipRoll:.13,lr:[[.14,-.99,.03],[.02,-1,.02]],ll:[[.2,-.95,.18],[.0,-.97,-.2]],lean:-.24},sit2:{r:[[-.2,-.8,.55],[.12,-.2,.97]],l:[[.24,-.8,.55],[-.12,-.28,.95]],lr:[[-.22,-.18,.96],[-.06,-1,.04]],ll:[[.24,-.18,.96],[.08,-1,.04]]},lean2:{r:[[-.2,-.9,.38],[-.12,.3,.95]],l:[[.24,-.95,-.12],[-.38,-.82,.32]],lr:[[-.03,-1,.02],[0,-1,0]],ll:[[.1,-.96,.22],[.02,-.92,-.36]],lean:.07},sit:{r:[[-.2,-.82,.5],[.08,-.15,.98]],l:[[.22,-.82,.5],[-.06,-.3,.95]],lr:[[-.1,-.2,.97],[-.02,-1,.05]],ll:[[.12,-.2,.97],[.04,-1,.05]]},hips:{r:[[-.62,-.72,.05],[.5,-.25,-.55]],l:[[.62,-.72,.05],[-.5,-.25,-.55]]},dart:{r:[[-.35,-.45,.8],[-.05,.85,.5]],l:[[.3,-.88,.3],[.15,-.7,.7]]}}[j.pose||'fold'];
   const aim=(bone,child,dir)=>{if(!bone||!child)return;bone.updateMatrixWorld(true);const bp=bone.getWorldPosition(new T.Vector3()),cp=child.getWorldPosition(new T.Vector3());const cur=cp.sub(bp).normalize();const dq=new T.Quaternion().setFromUnitVectors(cur,dir.clone().normalize());const wq=bone.getWorldQuaternion(new T.Quaternion()),pq=bone.parent.getWorldQuaternion(new T.Quaternion());bone.quaternion.copy(pq.invert().multiply(dq.multiply(wq)));bone.updateMatrixWorld(true);};
   if(B&&B.LeftArm&&B.RightArm&&P){const a=new T.Vector3(),c=new T.Vector3();B.LeftArm.getWorldPosition(a);(B.Spine2||B.Spine||fig).getWorldPosition(c);const S=a.sub(c);S.y=0;S.normalize();const U=new T.Vector3(0,1,0),F=new T.Vector3().crossVectors(S,U);
    const dv=v=>S.clone().multiplyScalar(v[0]).addScaledVector(U,v[1]).addScaledVector(F,v[2]);
    aim(B.RightArm,B.RightForeArm,dv(P.r[0]));aim(B.RightForeArm,B.RightHand,dv(P.r[1]));aim(B.LeftArm,B.LeftForeArm,dv(P.l[0]));aim(B.LeftForeArm,B.LeftHand,dv(P.l[1]));
    if(P.hipRoll&&B.Hips){B.Hips.rotateOnWorldAxis(F.clone().normalize(),P.hipRoll);B.Hips.updateMatrixWorld(true);}
    if(P.lr&&B.RightUpLeg){aim(B.RightUpLeg,B.RightLeg,dv(P.lr[0]));aim(B.RightLeg,B.RightFoot,dv(P.lr[1]));}
    if(P.ll&&B.LeftUpLeg){aim(B.LeftUpLeg,B.LeftLeg,dv(P.ll[0]));aim(B.LeftLeg,B.LeftFoot,dv(P.ll[1]));}
    if(P.lean&&(B.Spine1||B.Spine)){const sp=B.Spine1||B.Spine;sp.rotateOnWorldAxis(F.clone().normalize(),P.lean);sp.updateMatrixWorld(true);}
    if(j.pose!=='dart'){try{const dt=fig.userData.dt;if(dt)dt.visible=false;[B.LeftHand,B.RightHand].forEach(h=>h&&h.children.forEach(c=>{if(!c.isBone&&c.visible&&(c.userData.spare||(c.type==='Group'&&c.name!=='s3part')))c.visible=false;}));}catch(e){}}}
   if(j.curl){const nm=[];fig.traverse(o=>{if(o.isBone&&/RightHand(Index|Middle|Ring|Pinky)/.test(o.name)){o.rotateOnAxis(new T.Vector3(1,0,0),j.curl);nm.push(o.name);}if(o.isBone&&j.thumb&&/RightHandThumb/.test(o.name)){o.rotateOnAxis(new T.Vector3(0,0,1),j.thumb);}if(o.isBone&&j.curlL&&/LeftHand(Index|Middle|Ring|Pinky)/.test(o.name)){o.rotateOnAxis(new T.Vector3(1,0,0),j.curlL);}});console.log('curl',nm.length,nm.slice(0,4).join(','));fig.updateMatrixWorld(true);}if(P&&P.tilt&&B&&B.Head){B.Head.rotateX(P.tilt);}if(P&&P.hipTilt&&B&&B.Hips){B.Hips.rotateZ(P.hipTilt);if(B.Spine)B.Spine.rotateZ(-P.hipTilt*1.6);if(B.Head)B.Head.rotateZ(P.headTilt||0);}
   if(j.prop&&B&&B.RightHand){const MC=(hex,shin)=>{const cv=document.createElement('canvas');cv.width=cv.height=128;const x=cv.getContext('2d');const c=new T.Color(hex);const f=(k)=>'rgb('+Math.min(255,c.r*255*k|0)+','+Math.min(255,c.g*255*k|0)+','+Math.min(255,c.b*255*k|0)+')';const gr=x.createRadialGradient(44,40,4,64,64,64);gr.addColorStop(0,shin?'#fff':f(1.5));gr.addColorStop(shin?.12:.25,f(1.25));gr.addColorStop(.6,f(.95));gr.addColorStop(1,f(.35));x.fillStyle=gr;x.fillRect(0,0,128,128);const t=new T.CanvasTexture(cv);if(T.sRGBEncoding)t.encoding=T.sRGBEncoding;return new T.MeshMatcapMaterial({matcap:t});};const b0=new T.Box3().setFromObject(fig),hgt=b0.getSize(new T.Vector3()).y;const g=new T.Group();
    if(j.prop==='mug'){const k=j.pk||1;const body=MC(0xb3322a,1);const cream=MC(0xf1e8d6,0);
     const c=new T.Mesh(new T.CylinderGeometry(hgt*.041*k,hgt*.037*k,hgt*.085*k,28,1,true),body);c.material.side=T.DoubleSide;g.add(c);
     const inn=new T.Mesh(new T.CylinderGeometry(hgt*.037*k,hgt*.035*k,hgt*.083*k,28,1,true),cream);inn.material.side=T.BackSide;g.add(inn);
     const bot=new T.Mesh(new T.CircleGeometry(hgt*.037*k,28),body);bot.rotation.x=Math.PI/2;bot.position.y=-hgt*.0425*k;g.add(bot);
     const rim=new T.Mesh(new T.TorusGeometry(hgt*.039*k,hgt*.0025*k,6,28),cream);rim.rotation.x=Math.PI/2;rim.position.y=hgt*.0425*k;g.add(rim);
     const hd=new T.Mesh(new T.TorusGeometry(hgt*.022*k,hgt*.0065*k,10,18,Math.PI*1.15),body);hd.rotation.z=-Math.PI*.575;hd.position.x=hgt*.044*k;g.add(hd);
     const tea=new T.Mesh(new T.CircleGeometry(hgt*.036*k,28),MC(0x5b3519,1));tea.rotation.x=-Math.PI/2;tea.position.y=hgt*.03*k;g.add(tea);}
    else if(j.prop==='beer'){const k=j.pk||1;const gl=MC(0x7a3a12,1);
     const b1=new T.Mesh(new T.CylinderGeometry(hgt*.023*k,hgt*.023*k,hgt*.065*k,22),gl);g.add(b1);
     const sh=new T.Mesh(new T.CylinderGeometry(hgt*.009*k,hgt*.021*k,hgt*.03*k,22),gl);sh.position.y=hgt*.0475*k;g.add(sh);
     const nk=new T.Mesh(new T.CylinderGeometry(hgt*.0085*k,hgt*.009*k,hgt*.02*k,16),gl);nk.position.y=hgt*.075*k;g.add(nk);
     const cap=new T.Mesh(new T.CylinderGeometry(hgt*.0095*k,hgt*.0095*k,hgt*.006*k,16),MC(0xd4ad45,1));cap.position.y=hgt*.088*k;g.add(cap);
     const lab=new T.Mesh(new T.CylinderGeometry(hgt*.0233*k,hgt*.0233*k,hgt*.032*k,22,1,true),MC(0xe6d8b8,0));lab.position.y=-hgt*.005*k;g.add(lab);}
    else if(j.prop==='phone'){const ph=new T.Mesh(new T.BoxGeometry(hgt*.06,hgt*.11,hgt*.01),new T.MeshStandardMaterial({color:0x15171c,roughness:.3,metalness:.4}));const sc=new T.Mesh(new T.PlaneGeometry(hgt*.062,hgt*.12),new T.MeshBasicMaterial({color:0x5a8cff}));sc.position.z=-hgt*.0055;sc.rotation.y=Math.PI;ph.add(sc);ph.rotation.x=-1.0;g.add(ph);}
    const hp=B.RightHand.getWorldPosition(new T.Vector3());{const fa=B.RightForeArm.getWorldPosition(new T.Vector3());const dir=hp.clone().sub(fa).normalize();hp.addScaledVector(dir,hgt*(j.grip||.03));}fig.add(g);fig.worldToLocal(hp);g.position.copy(hp);const fw=new T.Vector3(0,0,1).applyQuaternion(fig.quaternion.clone().invert());if(j.prop==='phone'){g.position.addScaledVector(new T.Vector3(0,0,j.match?-1:-1),hgt*.07);g.position.y+=hgt*.02;g.position.x-=hgt*.05;}else{const o=j.po||[0,.025,.03];g.position.addScaledVector(new T.Vector3(0,0,-1),hgt*o[2]);g.position.y+=hgt*o[1];g.position.x+=hgt*o[0];}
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
