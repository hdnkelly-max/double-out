
# ---------------------------------------------------------------------------------------------------------------
# WALKING (Hayden 29 Nov: "I would get stuck behind cars, it should auto walk around them")
#  1. every tap path-finds (A* on a 0.25 m grid over the same solids blocked() uses: buildings, parked cars, posts,
#     signs, trees, fences) and walks a smoothed path; doors path to their trigger spot
#  2. moving traffic (TRAFFIC) brakes for the player on the road or the crossing; the player only ever waits a moment
#  3. a tap on something solid walks to the nearest reachable free spot
#  4. never stand still pushing: no progress for 0.5 s -> re-path from here (3 tries), then glide past for 0.6 s
R("function blocked(x,z){if(x<-15", "function blocked(x,z){return blockedS(x,z)||(typeof TRAFFIC!=='undefined'&&!!trafficHit(x,z))}\nfunction blockedS(x,z){if(x<-15")
R("let path=[],goal=null,stuck=0,best=1e9;", r"""let path=[],goal=null,stuck=0,best=1e9;
/* ---- nav grid + A* (Experience, walking fix) ---- */
const NAV={c:.25,x0:-15,z0:ZMIN,nx:0,nz:0,g:null};
function navBuild(){NAV.nx=Math.ceil(30/NAV.c)+1;NAV.nz=Math.ceil((13-ZMIN)/NAV.c)+1;NAV.g=new Uint8Array(NAV.nx*NAV.nz);
  for(let j=0;j<NAV.nz;j++)for(let i=0;i<NAV.nx;i++)NAV.g[j*NAV.nx+i]=blockedS(NAV.x0+i*NAV.c,NAV.z0+j*NAV.c)?1:0}
const nIx=x=>Math.max(0,Math.min(NAV.nx-1,Math.round((x-NAV.x0)/NAV.c))),nIz=z=>Math.max(0,Math.min(NAV.nz-1,Math.round((z-NAV.z0)/NAV.c)));
const nFree=(i,j)=>i>=0&&j>=0&&i<NAV.nx&&j<NAV.nz&&!NAV.g[j*NAV.nx+i];
function nNearest(i,j){if(nFree(i,j))return[i,j];for(let r=1;r<80;r++)for(let a=-r;a<=r;a++)for(const [di,dj] of[[a,-r],[a,r],[-r,a],[r,a]])if(nFree(i+di,j+dj))return[i+di,j+dj];return[i,j]}
function nLos(ax,az,bx,bz){const d=Math.hypot(bx-ax,bz-az),n=Math.max(1,Math.ceil(d/.1));for(let k=0;k<=n;k++){const t=k/n;if(blocked(ax+(bx-ax)*t,az+(bz-az)*t))return false}return true}
function findPath(sx,sz,tx,tz){if(!NAV.g)navBuild();const stamped=[];if(typeof TRAFFIC!=='undefined')for(const c of TRAFFIC)for(let z=c.z-2.5;z<=c.z+2.5;z+=NAV.c)for(let x=c.x-1.3;x<=c.x+1.3;x+=NAV.c){const k=nIz(z)*NAV.nx+nIx(x);if(!NAV.g[k]){NAV.g[k]=2;stamped.push(k)}}
  try{return findPath0(sx,sz,tx,tz)}finally{for(const k of stamped)NAV.g[k]=0}}
function findPath0(sx,sz,tx,tz){const W=NAV.nx,ss=nNearest(nIx(sx),nIz(sz)),tt=nNearest(nIx(tx),nIz(tz)),si=ss[0],sj=ss[1],ti=tt[0],tj=tt[1],S=sj*W+si,TG=tj*W+ti;
  const N=W*NAV.nz,gS=new Float32Array(N).fill(1e9),from=new Int32Array(N).fill(-1),done=new Uint8Array(N),H=[];
  const h=k=>{const i=k%W,j=(k/W)|0,dx=Math.abs(i-ti),dz=Math.abs(j-tj);return Math.max(dx,dz)+.414*Math.min(dx,dz)};
  const push=(f,k)=>{H.push([f,k]);let c=H.length-1;while(c){const q=(c-1)>>1;if(H[q][0]<=H[c][0])break;const t=H[q];H[q]=H[c];H[c]=t;c=q}};
  const pop=()=>{const top=H[0],l=H.pop();if(H.length){H[0]=l;let c=0;for(;;){const a=2*c+1,b=a+1;let m=c;if(a<H.length&&H[a][0]<H[m][0])m=a;if(b<H.length&&H[b][0]<H[m][0])m=b;if(m===c)break;const t=H[m];H[m]=H[c];H[c]=t;c=m}}return top};
  gS[S]=0;push(h(S),S);const D=[[1,0,1],[-1,0,1],[0,1,1],[0,-1,1],[1,1,1.414],[1,-1,1.414],[-1,1,1.414],[-1,-1,1.414]];let found=S===TG;
  while(H.length&&!found){const k=pop()[1];if(done[k])continue;done[k]=1;if(k===TG){found=true;break}const i=k%W,j=(k/W)|0;
    for(const d of D){const a=i+d[0],b=j+d[1];if(!nFree(a,b))continue;if(d[0]&&d[1]&&(!nFree(i+d[0],j)||!nFree(i,j+d[1])))continue;const n=b*W+a,rx=NAV.x0+a*NAV.c,rz=NAV.z0+b*NAV.c,g2=gS[k]+d[2]*(Math.abs(rx)<3.1&&Math.abs(rz-9)>1.4?2.2:1);   /* footpaths and the zebra (z 9) are cheaper than walking down the road */if(g2<gS[n]){gS[n]=g2;from[n]=k;push(g2+h(n),n)}}}
  // unreachable target (behind a building, in a fenced yard): walk to the reachable spot closest to it
  let END=TG;if(!found){let bh=1e9;for(let k=0;k<N;k++)if(done[k]){const v=h(k);if(v<bh){bh=v;END=k}}if(END===S)return[];}
  const raw=[];for(let k=END;k!==-1&&k!==S;k=from[k])raw.push([NAV.x0+(k%W)*NAV.c,NAV.z0+((k/W)|0)*NAV.c]);raw.reverse();
  const out=[];let ax=sx,az=sz,i=0;while(i<raw.length){let j=raw.length-1;while(j>i&&!nLos(ax,az,raw[j][0],raw[j][1]))j--;out.push(new V3(raw[j][0],0,raw[j][1]));ax=raw[j][0];az=raw[j][1];i=j+1}
  if(found&&!blocked(tx,tz)){if(nLos(ax,az,tx,tz)){if(out.length)out[out.length-1].set(tx,0,tz);else out.push(new V3(tx,0,tz))}else if(Math.hypot(tx-ax,tz-az)<.8)out.push(new V3(tx,0,tz))}   /* the last few cm off the grid: local steering does it */
  return out}
let navEnd=null,navGoalPts=null,unstuck=0,glide=0,finTry=0;
function planFrom(pts){let x=player.position.x,z=player.position.z,out=[];for(const p of pts){const seg=findPath(x,z,p.x,p.z);if(!seg)continue;out=out.concat(seg);if(seg.length){x=seg[seg.length-1].x;z=seg[seg.length-1].z}}return out}""")
R("function setGoal(pts,id){path=pts.map(p=>p.clone());goal=id||null;stuck=0;best=1e9;",
  "function setGoal(pts,id){navGoalPts=pts.map(p=>p.clone());path=planFrom(navGoalPts);navEnd=(navGoalPts.length&&!blockedS(navGoalPts[navGoalPts.length-1].x,navGoalPts[navGoalPts.length-1].z)?navGoalPts[navGoalPts.length-1].clone():path.length?path[path.length-1].clone():player.position.clone());finTry=0;goal=id||null;stuck=0;best=1e9;unstuck=0;glide=0;")
R("""  if(path.length){const p=path[0];const blk=stepToward(player,p.x,p.z,7.5,dt);const d=Math.hypot(p.x-player.position.x,p.z-player.position.z);
    if(d<.08){""","""  if(path.length){const p=path[0];const dd=Math.max(.001,Math.hypot(p.x-player.position.x,p.z-player.position.z));let blk=false;
    const carIn=null;   /* the player never waits on a car: cars yield (trafficTick) */
    if(carIn){blk=true}else if(glide>0){glide-=dt;const st=Math.min(dd,7.5*dt);player.position.x+=(p.x-player.position.x)/dd*st;player.position.z+=(p.z-player.position.z)/dd*st;player.userData.yaw=Math.atan2(p.x-player.position.x,p.z-player.position.z)}
    else blk=stepToward(player,p.x,p.z,7.5,dt);const d=Math.hypot(p.x-player.position.x,p.z-player.position.z);
    if(d<.08){""")
R("""    if(d<best-.05){best=d;stuck=0}else{stuck+=dt;if(blk||stuck>.8){path=[];moving=false;best=1e9}}}""",
  """    if(d<best-.05){best=d;stuck=0}else if(!carIn){stuck+=dt;
      if(stuck>.5&&unstuck<3){unstuck++;stuck=0;best=1e9;const np=planFrom([navEnd]);if(np.length)path=np}
      else if(stuck>.5){glide=.6;stuck=0;best=1e9;unstuck=0}}
    if(carIn)moving=false}""")
R("    if(d<.08){path.shift();best=1e9;", "    if(d<.08){path.shift();best=1e9;if(!path.length&&navEnd&&finTry<6&&Math.hypot(navEnd.x-player.position.x,navEnd.z-player.position.z)>.25){finTry++;const np=planFrom([navEnd]);if(np.length){path=np}}")
R("const FIGS=[player,...NPCS.map(n=>n.g)];", r"""const FIGS=[player,...NPCS.map(n=>n.g)];
/* ---- moving traffic (Experience): small cars on the centre line that stop for you ---- */
const TRAFFIC=[];
function mkCar(c){const g=new T.Group(),add=(geo,col,x,y,z,basic)=>{const m=new T.Mesh(geo,basic?new T.MeshBasicMaterial({color:col,transparent:true}):new T.MeshPhongMaterial({color:col,shininess:30,specular:0x222222,transparent:true}));m.position.set(x,y,z);g.add(m);return m};
  /* same shapes as the parked cars (rbox/cyl), a compact so it fits the centre line between them */
  add(rbox(1.75,.72,4.0,.3),c,0,.78,0);add(rbox(1.62,.66,2.2,.3),c,0,1.36,-.15);add(rbox(1.66,.48,2.0,.18),0x2a3440,0,1.42,-.15);
  for(const a of[-1,1])for(const b of[-1.25,1.25])add(cyl(.38,.38,.3,12).rotateZ(Math.PI/2),0x1c1d21,a*.82,.38,b);
  for(const a of[-.55,.55]){add(new T.PlaneGeometry(.35,.16),0xfff2c8,a,.9,2.01,true);add(new T.PlaneGeometry(.3,.14).rotateY(Math.PI),0xd0202a,a,.9,-2.01,true)}
  g.scale.set(.64,.92,.82);scene.add(g);return g}
function trafficSpawn(n){for(let k=0;k<n;k++){const dir=k%2?1:-1;const g=mkCar([0xc8202a,0xe9e4d8,0x2f6f9a][k%3]);const c={g,x:0,z:dir>0?-18:10-k*6,dir,v:3.6,vmax:3.6,stopFor:0};g.position.set(c.x,0,c.z);g.rotation.y=dir>0?0:Math.PI;TRAFFIC.push(c)}}
function trafficHit(x,z){for(const c of TRAFFIC)if(Math.abs(x-c.x)<.95&&Math.abs(z-c.z)<2.1)return c;return null}
function trafficTick(dt){const px=player.position.x,pz=player.position.z;let crossing=false,sx=Math.sign(px);for(const q of path){if(Math.abs(q.x)<3.2||Math.sign(q.x)!==sx){crossing=true;break}}
  for(const c of TRAFFIC){const ahead=(pz-c.z)*c.dir;
    // you're on the road (or stepping onto it) in front of this car: it brakes to stop 2.6 m short and waits until you're clear
    const onRoad=Math.abs(px)<3.2||(crossing&&Math.abs(px)<6.5);
    const inLane=Math.abs(px-c.x)<(path.length?1.05:.9)||crossing;   /* someone standing beside the lane doesn't hold the traffic up */const inFront=ahead>-2.6&&ahead<13&&onRoad&&inLane;let want=c.vmax;
    if(inFront){const room=ahead-3;want=room<=0?0:Math.min(c.vmax,room*1.2);c.stopFor=.6}else if(c.stopFor>0){c.stopFor-=dt;want=0}
    c.v+=(want-c.v)*Math.min(1,dt*(want<c.v?6:1.5));c.z+=c.dir*c.v*dt;
    if(c.dir>0&&c.z>14)c.z=-21;if(c.dir<0&&c.z<-21)c.z=14;c.g.position.set(c.x,0,c.z);
    /* the far end: cars turn off before the arena barrier (fade over the last 3 m, fade in when they come back) */const fo=Math.max(0,Math.min(1,(c.z+21)/3));c.g.traverse(o=>{if(o.material)o.material.opacity=fo});c.g.visible=fo>.02}}
trafficSpawn(/week=7/.test(location.search)?2:1);""")
R("  // NPCs\n","  trafficTick(dt);\n  // NPCs\n")
R("window.TOWN={G,PLACES,PERF,player,R,cam,","window.TOWN_NAV={findPath,blocked,navBuild,trafficTick,TRAFFIC,setGoal:(pts,id)=>setGoal(pts,id),tapWorld:(x,z)=>{for(const k in PLACES){const p=PLACES[k];if(Math.hypot(x-p.trig.x,z-p.trig.z)<1.1){setGoal([...(p.via||[]),p.trig],p.id);return p.id}}setGoal([freeSpot(new V3(x,0,z))],null);return null},state:()=>({path:path.length,end:navEnd&&{x:navEnd.x,z:navEnd.z},pos:{x:player.position.x,z:player.position.z},goal,glide,unstuck})};\nwindow.TOWN={G,PLACES,PERF,player,R,cam,")
# the player's walk as its own function (the frame calls it; tests can run it at a fixed step)
_a = h.index("  // player\n  let moving=false;\n"); _b = h.index("  animateFig(player,0,dt,moving);", _a)
_body = h[_a + len("  // player\n  let moving=false;\n"):_b]
h = h[:_a] + "  // player\n  let moving=walkTick(dt);\n" + h[_b:]
_f = h.index("function frame(now){")
h = h[:_f] + "function walkTick(dt){let moving=false;\n  /* a car was on the spot when we planned: once it moves, finish the walk */\n  if(!path.length&&navEnd&&finTry<8&&!G.inside&&Math.hypot(navEnd.x-player.position.x,navEnd.z-player.position.z)>.25&&!blocked(navEnd.x,navEnd.z)){finTry++;const np=planFrom([navEnd]);if(np.length)path=np}\n" + _body + "  return moving}\n" + h[_f:]
R("window.TOWN_NAV={findPath,", "window.TOWN_NAV={sim:(sec,st)=>{st=st||.05;for(let t=0;t<sec;t+=st){walkTick(st);trafficTick(st)}},findPath,")
