/* ---------- ambient chatter ---------- */
const CHAT=["Kev's throwing well tonight.","Shazza's hit three tons already.","Deano reckons the Cup is his.","League starts at 7, mate.","Mal's shouting. Get in quick.","Heard the RSA lot are watching."];
const bub=$('bubble');let bubT=6,bubNPC=null,bubLeft=0,ci=0;

/* ---------- fps / perf ---------- */
const fpsEl=$('fps');let showFps=/fps=1/.test(location.search);fpsEl.hidden=!showFps;
$('title').addEventListener('click',()=>{showFps=!showFps;fpsEl.hidden=!showFps});
const PERF={frames:0,acc:0,fps:0,log:[],low:0,adaptive:!/fixed=1/.test(location.search)};

/* ---------- loop ---------- */
const camOff=new V3(.8,14,15.5),camLook=new V3(),camPos=new V3(),tmpM=new T.Matrix4(),tmpQ=new T.Quaternion(),tmpV=new V3(),tmpS=new V3(1,1,1),up=new V3(0,1,0),Y=new T.Euler();
camPos.copy(player.position).add(camOff);cam.position.copy(camPos);
let last=performance.now(),tAll=0;
function animateFig(f,i,dt,moving){const u=f.userData;u.walk+=( (moving?1:0)-u.walk)*Math.min(1,dt*10);if(moving)u.phase+=dt*9.5;
  if(u.yaw!==undefined){let d=u.yaw-f.rotation.y;d=Math.atan2(Math.sin(d),Math.cos(d));f.rotation.y+=d*Math.min(1,dt*12)}
  const b=f.children[0],w=u.walk,s=Math.sin(u.phase);b.position.y=Math.abs(s)*.09*w+(1-w)*Math.sin(tAll*2+i)*.015;b.rotation.z=s*.05*w;b.rotation.x=.06*w;
  for(let k=0;k<2;k++){const sg=k?1:-1,sw=Math.sin(u.phase+(k?PI:0))*w;
    tmpV.set(sg*.2,.085+Math.max(0,Math.cos(u.phase+(k?PI:0)))*.12*w,sw*.24+.04).applyAxisAngle(up,f.rotation.y).add(f.position);
    tmpQ.setFromAxisAngle(up,f.rotation.y);tmpM.compose(tmpV,tmpQ,tmpS);feet.setMatrixAt(i*2+k,tmpM)}
  tmpV.set(f.position.x,.04,f.position.z);tmpM.compose(tmpV,tmpQ.identity(),tmpS);shadows.setMatrixAt(i,tmpM)}
function newNpcTarget(n){const sd=rnd()<.15?-n.side:n.side;n.side=sd;n.tx=sd*(3.2+rnd()*.6);n.tz=11-rnd()*35;n.wait=0}
NPCS.forEach(newNpcTarget);
function frame(now){requestAnimationFrame(frame);
  const dt=Math.min(.05,(now-last)/1000);last=now;tAll+=dt;
  // player
  let moving=false;
  if(path.length){const p=path[0];const blk=stepToward(player,p.x,p.z,4.6,dt);const d=Math.hypot(p.x-player.position.x,p.z-player.position.z);
    if(d<.08){path.shift();best=1e9;if(!path.length&&goal)player.userData.yaw=PLACES[goal].door?Math.atan2(PLACES[goal].door.x-player.position.x,PLACES[goal].door.z-player.position.z):PI}
    else moving=true;
    // give up if we stop closing on the target (wedged against something)
    if(d<best-.05){best=d;stuck=0}else{stuck+=dt;if(blk||stuck>.8){path=[];moving=false;best=1e9}}}
  animateFig(player,0,dt,moving);
  // NPCs
  NPCS.forEach((n,i)=>{let mv=false;if(n.wait>0)n.wait-=dt;else{const done=Math.hypot(n.tx-n.g.position.x,n.tz-n.g.position.z)<.1;const blk=stepToward(n.g,n.tx,n.tz,n.speed,dt);
      if(done||blk){n.wait=1+rnd()*3;newNpcTarget(n);n.wait=1+rnd()*2.5}else mv=true}
    animateFig(n.g,i+1,dt,mv)});
  feet.instanceMatrix.needsUpdate=true;shadows.instanceMatrix.needsUpdate=true;
  // marker
  if(marker.material.opacity>0){marker.material.opacity=Math.max(0,marker.material.opacity-dt*(path.length?.25:1.6));marker.scale.setScalar(1+.15*Math.sin(tAll*8))}
  // doors
  if(!G.inside){let nearId=null;for(const k in PLACES){const p=PLACES[k];if(Math.hypot(player.position.x-p.trig.x,player.position.z-p.trig.z)<1.25){nearId=k;break}}
    if(nearId&&!moving&&!path.length&&G.dismissed!==nearId&&sheet.dataset.state!=='door:'+nearId)doorCard(nearId);
    if(!nearId){if(sheet.dataset.state&&sheet.dataset.state.startsWith('door:'))hideSheet();G.near=null;G.dismissed=null}}
  // ambient
  pubGlow.material.opacity=.45+.2*Math.sin(tAll*2.2)+.06*Math.sin(tAll*13.7);
  arenaGlow.material.opacity=.2+.06*Math.sin(tAll*1.3);pools.material.opacity=.5+.06*Math.sin(tAll*2.1);
  bubT-=dt;if(bubT<0&&!G.inside){let best=null,bd=11;for(const n of NPCS){const d=n.g.position.distanceTo(player.position);if(d<bd){bd=d;best=n}}
    if(best){bubNPC=best;bubLeft=3.2;bub.textContent=CHAT[ci++%CHAT.length];bub.classList.add('on')}bubT=8+rnd()*4}
  if(bubNPC){bubLeft-=dt;tmpV.copy(bubNPC.g.position);tmpV.y=2.45;tmpV.project(cam);
    if(bubLeft<0||tmpV.z>1||G.inside){bub.classList.remove('on');if(bubLeft<-.4)bubNPC=null}
    else bub.style.transform=`translate(${(tmpV.x*.5+.5)*innerWidth}px,${(-tmpV.y*.5+.5)*innerHeight}px) translate(-50%,-100%)`}
  // camera: 3/4 follow
  const cxp=Math.max(-1,Math.min(1,player.position.x*.3));camLook.set(cxp,1,player.position.z-5.5);
  tmpV.copy(player.position).add(camOff);tmpV.x=cxp+camOff.x;
  camPos.lerp(tmpV,1-Math.exp(-dt*3.2));cam.position.copy(camPos);cam.lookAt(camLook);
  R.render(scene,cam);
  // perf
  PERF.frames++;PERF.acc+=dt;if(PERF.acc>=.5){PERF.fps=PERF.frames/PERF.acc;PERF.log.push(PERF.fps);if(PERF.log.length>120)PERF.log.shift();PERF.frames=0;PERF.acc=0;
    if(PERF.adaptive&&dpr>1){PERF.low=PERF.fps<42?PERF.low+1:0;if(PERF.low>=6){dpr=Math.max(1,dpr-.5);R.setPixelRatio(dpr);R.setSize(innerWidth,innerHeight);PERF.low=0}}
    if(showFps){const i=R.info.render;fpsEl.textContent=`${PERF.fps.toFixed(0)} fps · ${i.calls} calls\n${(i.triangles/1000).toFixed(1)}k tris · dpr ${dpr}`}}
}
function resize(){cam.aspect=innerWidth/innerHeight;cam.fov=cam.aspect<.75?62:44;cam.updateProjectionMatrix();R.setSize(innerWidth,innerHeight)}
addEventListener('resize',resize);resize();
requestAnimationFrame(frame);
// test hooks
window.TOWN={G,PLACES,PERF,player,R,cam,
  screen(x,y,z){tmpV.set(x,y,z).project(cam);return{x:(tmpV.x*.5+.5)*innerWidth,y:(-tmpV.y*.5+.5)*innerHeight,on:tmpV.z<1&&Math.abs(tmpV.x)<1&&Math.abs(tmpV.y)<1}},
  state:()=>({x:player.position.x,z:player.position.z,moving:path.length>0,goal,path:path.map(p=>[+p.x.toFixed(2),+p.z.toFixed(2)]),sheet:sheet.dataset.state||'',inside:G.inside,calls:R.info.render.calls,tris:R.info.render.triangles})};
