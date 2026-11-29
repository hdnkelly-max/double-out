// Per-trophy width profile: for each height slice, the half-width (|x| and |z|) of all geometry. Finds the stem (narrowest point between plinth and bowl).
const T=require('../s4a/node_modules/three');T.CanvasTexture=function(){return new T.Texture();};global.window=global;const ctx=()=>new Proxy(function(){},{get:(t,k)=>k==='measureText'?()=>({width:10}):(k==='canvas'?{}:(...a)=>ctx()),set:()=>true,apply:()=>ctx()});global.document={createElement:()=>({getContext:()=>ctx(),width:0,height:0,style:{}})};global.HTMLCanvasElement=function(){};
require('../s4a/s4/trophies.js');const TR=window.TOPS_TROPHY;
const out={};
for(const id of Object.keys(TR.LIST||{})){
  let g;try{g=TR.build(T,id,{name:'X'});}catch(e){out[id]={err:e.message};continue;}
  g.updateMatrixWorld(true);const sp=TR.spec(id);const H=sp.h,N=60,w=[],rc=new T.Raycaster();const ms=[];g.traverse(o=>{if(o.isMesh){o.material.side=T.DoubleSide;ms.push(o);}});
  for(let k=0;k<N;k++){const y=(k+.5)/N*H;let m=0;for(const [ox,oz,dx,dz] of [[1,0,-1,0],[-1,0,1,0],[0,1,0,-1],[0,-1,0,1]]){rc.set(new T.Vector3(ox,y,oz),new T.Vector3(dx,0,dz));const h=rc.intersectObjects(ms,false)[0];if(h)m=Math.max(m,Math.abs(dx?h.point.x:h.point.z));}w.push(+m.toFixed(3));}
  const bb=new T.Box3().setFromObject(g);
  out[id]={h:H,realH:+bb.max.y.toFixed(3),W:+(bb.max.x-bb.min.x).toFixed(3),D:+(bb.max.z-bb.min.z).toFixed(3),prof:w.map(x=>+x.toFixed(3))};
}
console.log(JSON.stringify(out));
