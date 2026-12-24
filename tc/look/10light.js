/* S5 LOOK: LIGHT (24 Dec, branch look-light). The people stand IN the room.
   What it does (only while window.TOPS_LOOK; ?look=0 = today's output):
   1. Rooms: s4/look/venues/<key>_{walk,oche,pane}.webp, <key>_env.webp, <key>.json (key = pub club opens dpnz tt tc palace). Drawn as a quad fixed to the camera, cover-fitted to the
      viewport it is drawn in (not the canvas), with a slow drift, a little glow from the plate's own lamps and a focus falloff. A venue with files missing keeps today's painted plate and gets
      the light recipe in DEF below.
   2. Figures: one ShaderMaterial for every Tripo figure (player, opponent, walk-on, portraits, hero, home). Room light = 9 SH coefficients read once from the env picture plus one mip-mapped
      lookup for reflections; one key, one rim, one fill (all in camera space, as the venue json gives them); two small depth maps of the figure itself (from the key, and from straight above for
      the soft occlusion under chin, jaw and arms). No scene light reaches it, so a venue rebuild never re-links it.
   3. Grade: exposure, a shoulder that rolls off by the largest channel (skin keeps its hue and never clips), haze, dither; a vignette quad over the pane and the walk-on.
   4. Render scale: 2.25 device px per CSS px on a phone (was 1.5), stepping down once or twice if frames run long.
   Hooks in game4.js: window.TOPS_LKCTX (scene refs), trLitApply -> fig(), rigFrom / castgTint -> TOPS_LKRM (roughness maps), s3RoomTick -> has(), the portrait functions -> shot().
   No allocations per frame; scoring, throw timing, dart flight and poses are not touched. */
(function () {
  if (!window.TOPS_LOOK) return;
  const T = window.THREE, R = window.TOPS_R, CX = window.TOPS_LKCTX; if (!T || !R || !CX || !R.capabilities.isWebGL2) return;
  const KEYS = ['pub', 'club', 'opens', 'dpnz', 'tt', 'tc', 'palace'], DIR = 's4/look/venues/', V3 = T.Vector3, RM = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  const clampT = t => Math.max(0, Math.min(6, t | 0)), err = (w, e) => { (window.TOPS_LIT_ERR = window.TOPS_LIT_ERR || []).push(w + ': ' + (e && e.message || e)); };

  /* light recipe per level, used until (or instead of) the venue's own json. Directions point from the figure to the light in camera space: x right, y up, z toward the camera.
     sky / mid / floor colour the stand-in room for the SH when there is no env picture. */
  const DEF = [
    { envGain: 1, key: { dir: [-.55, .62, .56], color: [1, .77, .52], intensity: 2.5 }, rim: { dir: [.72, .42, -.55], color: [1, .62, .3], intensity: 2.2 }, fill: { dir: [.8, .1, .6], color: [.55, .62, .6], intensity: .3 }, shadow: { color: [.05, .025, .015], opacity: .6 }, exposure: 1, haze: .03, sky: [.30, .19, .11], mid: [.27, .15, .08], floor: [.12, .06, .035] },
    { envGain: 1, key: { dir: [-.5, .7, .5], color: [1, .84, .64], intensity: 2.4 }, rim: { dir: [.7, .5, -.5], color: [1, .78, .5], intensity: 1.9 }, fill: { dir: [.8, .1, .6], color: [.6, .66, .7], intensity: .35 }, shadow: { color: [.05, .03, .02], opacity: .55 }, exposure: 1, haze: .02, sky: [.42, .33, .24], mid: [.30, .21, .14], floor: [.14, .08, .06] },
    { envGain: 1, key: { dir: [-.45, .75, .5], color: [1, .93, .82], intensity: 2.3 }, rim: { dir: [.7, .5, -.5], color: [1, .7, .5], intensity: 1.8 }, fill: { dir: [.8, .1, .6], color: [.75, .8, .9], intensity: .4 }, shadow: { color: [.04, .035, .03], opacity: .5 }, exposure: 1, haze: .02, sky: [.5, .46, .4], mid: [.30, .24, .2], floor: [.16, .11, .08] },
    { envGain: 1, key: { dir: [-.5, .68, .54], color: [.96, .95, 1], intensity: 2.5 }, rim: { dir: [.75, .45, -.5], color: [1, .28, .22], intensity: 2.6 }, fill: { dir: [.8, .1, .6], color: [.5, .58, .85], intensity: .35 }, shadow: { color: [.02, .02, .035], opacity: .6 }, exposure: 1, haze: .04, sky: [.2, .2, .27], mid: [.15, .13, .2], floor: [.08, .06, .08] },
    { envGain: 1, key: { dir: [-.5, .7, .5], color: [1, .96, .88], intensity: 2.5 }, rim: { dir: [.75, .45, -.5], color: [.45, 1, .55], intensity: 2.3 }, fill: { dir: [.8, .1, .6], color: [1, .82, .4], intensity: .35 }, shadow: { color: [.02, .03, .02], opacity: .6 }, exposure: 1, haze: .05, sky: [.2, .24, .19], mid: [.16, .19, .13], floor: [.09, .09, .06] },
    { envGain: 1, key: { dir: [-.4, .8, .45], color: [.95, .98, 1], intensity: 2.4 }, rim: { dir: [.7, .55, -.45], color: [.85, .93, 1], intensity: 2 }, fill: { dir: [.8, .1, .6], color: [.8, .88, 1], intensity: .45 }, shadow: { color: [.03, .035, .045], opacity: .5 }, exposure: 1, haze: .02, sky: [.55, .58, .64], mid: [.32, .34, .4], floor: [.18, .19, .22] },
    { envGain: 1, key: { dir: [-.5, .68, .54], color: [1, .93, .8], intensity: 2.7 }, rim: { dir: [.75, .45, -.5], color: [1, .55, .25], intensity: 3 }, fill: { dir: [.8, .1, .6], color: [.85, .3, .32], intensity: .4 }, shadow: { color: [.03, .015, .02], opacity: .65 }, exposure: 1, haze: .07, sky: [.17, .12, .15], mid: [.17, .09, .09], floor: [.1, .05, .04] }
  ];
  /* portraits (avatars, title, locker, home): the same shader in a small studio, a warm key and a cool edge, so a face reads at 40 px */
  const STUDIO = { envGain: 1, key: { dir: [-.5, .55, .67], color: [1, .9, .77], intensity: 2.5 }, rim: { dir: [.8, .4, -.45], color: [.72, .85, 1], intensity: 2.4 }, fill: { dir: [.85, .05, .5], color: [.62, .72, .9], intensity: .45 }, shadow: { color: [0, 0, 0], opacity: .5 }, exposure: 1.04, haze: 0, sky: [.42, .42, .44], mid: [.24, .23, .24], floor: [.12, .1, .09] };

  /* ---------- uniforms every figure shares ---------- */
  const v3 = (a, b, c) => new V3(a, b, c), white = new T.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1, T.RGBAFormat); white.needsUpdate = true;
  const mid = new T.DataTexture(new Uint8Array([0, 200, 0, 255]), 1, 1, T.RGBAFormat); mid.needsUpdate = true;
  const U = { uSH: { value: Array.from({ length: 9 }, () => v3(0, 0, 0)) }, uEnv: { value: white }, uEnvG: { value: 1 }, uKeyD: { value: v3(-.5, .7, .5) }, uKeyC: { value: v3(1, 1, 1) }, uRimD: { value: v3(.7, .5, -.5) }, uRimC: { value: v3(1, 1, 1) },
    uFilD: { value: v3(.8, .1, .6) }, uFilC: { value: v3(0, 0, 0) }, uExp: { value: 1 }, uHaze: { value: new T.Vector4(0, 0, 0, 0) }, uShK: { value: white }, uShT: { value: white }, uMK: { value: new T.Matrix4() }, uMT: { value: new T.Matrix4() }, uShOn: { value: 0 },
    uBg: { value: white }, uBgA: { value: new T.Vector4(1, 1, 0, 0) }, uBgR: { value: new T.Vector4(0, 0, 1, 1) }, uWrap: { value: 0 } };

  const VS = `
varying vec2 vUv; varying vec3 vN, vP, vB, vBn; varying vec4 vSK, vST; varying float vHd;
uniform mat4 uMK, uMT; uniform float uBS; attribute float aHd;
#include <common>
#include <skinning_pars_vertex>
void main(){
  vUv = uv; vHd = aHd; vB = position*uBS; vBn = normal;
  #include <beginnormal_vertex>
  #include <skinbase_vertex>
  #include <skinnormal_vertex>
  #include <defaultnormal_vertex>
  vN = normalize(transformedNormal);
  #include <begin_vertex>
  #include <skinning_vertex>
  #include <project_vertex>
  vP = mvPosition.xyz;
  vec4 wp = modelMatrix*vec4(transformed,1.);
  vec3 wn = normalize(mat3(modelMatrix)*objectNormal);
  vSK = uMK*vec4(wp.xyz+wn*.010,1.);   /* the shadow lookups step off the surface: a hair for the key, a hand's width for the soft overhead occlusion */
  vST = uMT*vec4(wp.xyz+wn*.045,1.);
}`;
  const FS = `
precision highp float;
varying vec2 vUv; varying vec3 vN, vP, vB, vBn; varying vec4 vSK, vST; varying float vHd;
uniform sampler2D uMap, uNrm, uRgh, uEnv, uShK, uShT, uBg; uniform vec3 uCol; uniform float uKind, uHasRM, uNS;
uniform vec3 uSH[9]; uniform vec3 uKeyD, uKeyC, uRimD, uRimC, uFilD, uFilC; uniform float uEnvG, uExp, uShOn, uWrap; uniform vec4 uHaze, uBgA, uBgR; uniform vec4 uEyeA, uEyeB; uniform vec3 uEyeX;
#define PI 3.14159265
float sat(float x){return clamp(x,0.,1.);} vec3 sat3(vec3 x){return clamp(x,0.,1.);}
float lum(vec3 c){return dot(c,vec3(.2126,.7152,.0722));}
vec3 toLin(vec3 c){return mix(pow(c*.9478672986+.0521327014,vec3(2.4)),c*.0773993808,vec3(lessThanEqual(c,vec3(.04045))));}
vec3 toS(vec3 c){return mix(1.055*pow(max(c,vec3(0.)),vec3(.41666))-.055,c*12.92,vec3(lessThanEqual(c,vec3(.0031308))));}
float ign(vec2 p){return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715))));}
float h31(vec3 p){p=fract(p*.1031);p+=dot(p,p.zyx+31.32);return fract((p.x+p.y)*p.z);}
float vn(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(h31(i),h31(i+vec3(1,0,0)),f.x),mix(h31(i+vec3(0,1,0)),h31(i+vec3(1,1,0)),f.x),f.y),mix(mix(h31(i+vec3(0,0,1)),h31(i+vec3(1,0,1)),f.x),mix(h31(i+vec3(0,1,1)),h31(i+vec3(1,1,1)),f.x),f.y),f.z);}
vec3 irr(vec3 n){return max(vec3(0.),uSH[0]*.886227+2.*.511664*(uSH[1]*n.y+uSH[2]*n.z+uSH[3]*n.x)+2.*.429043*(uSH[4]*n.x*n.y+uSH[5]*n.y*n.z+uSH[7]*n.x*n.z)+uSH[6]*(.743125*n.z*n.z-.247708)+uSH[8]*.429043*(n.x*n.x-n.y*n.y));}
vec3 envS(vec3 d,float lod){vec2 u=vec2(atan(d.x,-d.z)*.15915494+.5,asin(clamp(d.y,-1.,1.))*.31830989+.5);vec3 c=texture2DLodEXT(uEnv,u,lod).rgb;c=c*c*(c*.3+.7);float l=lum(c);return c*(1.+2.5*l*l);}
float dep(sampler2D s,vec2 u){vec4 v=texture2D(s,u);return dot(v,vec4(.9961089/16777216.*1.,.9961089/65536.,.9961089/256.,.9961089));}
float pcf(sampler2D s,vec3 c,float r,float soft,float a){if(c.x<.01||c.x>.99||c.y<.01||c.y>.99)return 1.;float k=0.;for(int i=0;i<12;i++){float f=float(i)+.5,q=sqrt(f/12.)*r,t=f*2.3999632+a;k+=sat((dep(s,c.xy+vec2(cos(t),sin(t))*q)-c.z)/soft+1.);}return k/12.;}
float ggx(vec3 N,vec3 V,vec3 L,float r){vec3 H=normalize(V+L);float nh=sat(dot(N,H)),nv=sat(dot(N,V))+1e-3,nl=sat(dot(N,L)),a=r*r,a2=a*a,d=nh*nh*(a2-1.)+1.;float vis=.5/mix(2.*nl*nv,nl+nv,a);return a2/(PI*d*d)*vis*nl;}
vec3 perturb(vec3 N,vec2 m){vec3 q0=dFdx(vP),q1=dFdy(vP);vec2 s0=dFdx(vUv),s1=dFdy(vUv);vec3 a=cross(q1,N),b=cross(N,q0);vec3 t=a*s0.x+b*s1.x,bt=a*s0.y+b*s1.y;float dt=max(dot(t,t),dot(bt,bt));float s=dt==0.?0.:inversesqrt(dt);return normalize(t*(m.x*s)+bt*(m.y*s)+N);}
void main(){
  vec4 tx=texture2D(uMap,vUv); vec3 s=tx.rgb; float mx=max(s.r,max(s.g,s.b)),mn=min(s.r,min(s.g,s.b)),ch=(mx-mn)/max(mx,.02);
  /* what this pixel is: a recoloured shirt carries alpha 250 (castgTint), otherwise by colour; the player's three materials say it outright */
  float dyed=step(tx.a,.992), warm=step(s.b,s.g+.03)*step(s.g,s.r+.01);
  float skin=smoothstep(.20,.34,ch)*warm*smoothstep(.10,.24,mx)*(1.-dyed);
  if(uKind>.5) skin=uKind<1.5?smoothstep(.12,.26,ch)*warm*smoothstep(.16,.34,mx):0.;
  float hair=uKind>.5?(uKind<2.5&&uKind>1.5?1.:uKind<1.5?(1.-skin):0.):(1.-skin)*smoothstep(.35,.75,vHd)*(1.-dyed), cloth=sat(1.-skin-hair);
  vec3 alb=toLin(s)*uCol; float aL=lum(alb);
  vec3 N=normalize(vN); vec3 nm=texture2D(uNrm,vUv).xyz*2.-1.; N=perturb(N,nm.xy*uNS);
  vec3 Ng=normalize(vN),V=normalize(-vP); if(dot(Ng,V)<0.){N=-N;Ng=-Ng;}
  /* close detail, faded out before it can shimmer: a knit on cloth, mottling and pores on skin */
  vec3 an=abs(vBn); vec2 p=an.x>an.z?(an.y>an.x?vB.xz:vB.zy):(an.y>an.z?vB.xz:vB.xy); float px=length(fwidth(p)); float kf=(1.-smoothstep(.0011,.0026,px))*cloth;
  vec2 kp=p*vec2(1150.,980.); kp.x+=step(1.,mod(kp.y/3.14159,2.))*1.5708; float knit=sin(kp.x)*sin(kp.y);
  float mot=vn(vB*46.)*.6+vn(vB*140.)*.4, fine=vn(vB*900.);
  alb*=mix(1.,.84+.3*knit*kf+.16*vn(vB*34.),cloth);
  alb=mix(alb,max(alb,vec3(.012))*1.25+vec3(.0065,.0068,.0075),cloth*(1.-smoothstep(.02,.10,aL)));   /* a black polo is dark grey cotton, not a hole */
  vec3 sk=alb; float g=lum(sk); sk=mix(vec3(g),sk,1.16); sk*=mix(vec3(1.),vec3(1.05,.955,.94),(mot-.45)*1.3); alb=mix(alb,max(sk,vec3(0.)),skin);
  float rm=uHasRM>.5?texture2D(uRgh,vUv).g:.72;
  float rough=mix(mix(.86,.56,hair),clamp(mix(.50,rm,uHasRM*.75)+(mot-.5)*.16+(fine-.5)*.10*(1.-smoothstep(.0006,.0018,px)),.2,.75),skin);
  if(uHasRM>.5) rough=mix(rough,.16,smoothstep(.34,.16,rm)*vHd);     /* wet eyes and lips are in the roughness picture */
  float nv=sat(dot(N,V)), fr=pow(1.-nv,5.);
  /* the figure's own shadow, and the soft occlusion from above */
  float a=ign(gl_FragCoord.xy)*6.2831, sh=1., ao=1.;
  if(uShOn>.5){ sh=pcf(uShK,vSK.xyz,.0085,.004,a); ao=pcf(uShT,vST.xyz,.052,.02,a+1.7); }
  float aoA=mix(.34,1.,ao); vec3 aoC=pow(vec3(aoA),mix(vec3(1.),vec3(.78,1.05,1.14),skin));
  vec3 L=uKeyD; float nl=dot(N,L), ng=dot(Ng,L);
  /* skin: light wraps past the terminator, most in red; the shadow edge warms the same way */
  vec3 w=mix(vec3(.04),vec3(.34,.15,.09),skin); vec3 kd=sat3((vec3(mix(nl,ng,skin*.35))+w)/(1.+w)); kd*=mix(vec3(1.),kd*.35+.65,skin);
  vec3 shC=mix(vec3(sh),pow(vec3(sh),vec3(.62,1.,1.18)),skin);
  float fl=sat((dot(N,uFilD)+.4)/1.4), rl=sat(dot(N,uRimD)*.9+.1), edge=pow(1.-nv,2.2);
  vec3 E=irr(N)*uEnvG;
  vec3 dif=E*(1./PI)*aoC + uKeyC*kd*shC + uFilC*fl*aoA + uRimC*rl*(.22+.78*edge)*mix(1.,ao,.5)*.8;
  vec3 col=alb*dif;
  /* reflections */
  float f0=mix(mix(.026,.045,hair),.034,skin); vec3 Rf=reflect(-V,N); float lod=clamp(1.+rough*7.,0.,7.5);
  vec3 er=envS(Rf,lod)*uEnvG; float fE=f0+(max(1.-rough,f0)-f0)*fr; col+=er*fE*mix(1.,aoA,.8)*mix(.75,1.2,skin);
  col+=uKeyC*PI*.32*shC*(f0/.04)*.04*(ggx(N,V,L,rough)*mix(.55,1.,skin)+skin*.55*ggx(N,V,L,rough*.62));
  col+=uRimC*PI*.05*ggx(N,V,normalize(uRimD+vec3(0.,0.,.0)),max(rough,.38))*mix(.6,1.,skin);
  /* hair: a soft band across the strands */
  vec3 tg=normalize(cross(N,normalize(cross(vec3(0.,1.,0.)+N*.01,N)))); float th=dot(tg,normalize(V+L)); col+=hair*uKeyC*shC*(alb*.9+.012)*pow(sat(1.-th*th),26.)*sat(nl+.35)*.75;
  /* cloth: the fibre fuzz that lifts a dark shirt off the background */
  col+=cloth*pow(1.-nv,2.6)*(E*(1./PI)*aoA+uKeyC*sat(nl+.3)*shC*.35+uRimC*rl*.4)*mix(alb,vec3(aL*.5+.055),.75)*1.5;
  /* the room's own light bleeding round the outline */
  if(uWrap>.001){vec2 q=(gl_FragCoord.xy-uBgR.xy)/uBgR.zw; vec3 b=texture2DLodEXT(uBg,uBgA.zw+(q-.5)*uBgA.xy,6.).rgb; b=b*b; col+=b*pow(1.-nv,3.)*uWrap*mix(1.,.5,cloth);}
  /* catch lights, painted where a photographer would see the key: up and to the key's side of each iris */
  if(uEyeA.w>0.){vec3 up=vec3(0.,1.,0.); for(int i=0;i<2;i++){vec4 e=i==0?uEyeA:uEyeB; vec3 d=vB-e.xyz; float r=length(d-uEyeX*dot(d,uEyeX)*0.); vec3 rt=cross(up,uEyeX); vec2 c=vec2(dot(d,rt),d.y)/e.w; float hl=1.-smoothstep(.16,.30,length(c-vec2(sign(-L.x)*-.30,.32))); col+=hl*step(r,e.w*1.3)*uKeyC*.30*(sh*.6+.4);} }
  col*=uExp; col=mix(col,uHaze.rgb,uHaze.a);
  /* grade: a touch of contrast about middle grey, then roll the brightest channel into the shoulder and let only the very top bleach */
  col=pow(max(col,vec3(0.))/.18,vec3(1.06))*.18; float pk=max(col.r,max(col.g,col.b)); if(pk>.62){float d=.38,np=1.-d*d/(pk+d-.62); col*=np/pk; col=mix(col,vec3(np),1.-1./(.12*(pk-np)+1.));}
  gl_FragColor=vec4(toS(col)+(ign(gl_FragCoord.xy+17.)-.5)/255.,1.);
}`;

  /* ---------- the figure's own two depth maps ---------- */
  const DV = `#include <common>\n#include <skinning_pars_vertex>\nvoid main(){\n#include <skinbase_vertex>\n#include <begin_vertex>\n#include <skinning_vertex>\n#include <project_vertex>\n}`;
  const DF = `precision highp float; void main(){float v=gl_FragCoord.z*.9999; vec4 r=vec4(fract(v*vec3(16777216.,65536.,256.)),v); r.yzw-=r.xyz*(1./256.); gl_FragColor=r*(256./255.);}`;
  const dm = new T.ShaderMaterial({ vertexShader: DV, fragmentShader: DF, skinning: true, side: T.DoubleSide, fog: false, toneMapped: false }); dm.name = 'lk depth';
  const mkRT = n => { const r = new T.WebGLRenderTarget(n, n, { minFilter: T.NearestFilter, magFilter: T.NearestFilter, depthBuffer: true, stencilBuffer: false }); r.texture.generateMipmaps = false; return r; };
  let rtK = null, rtT = null; const cK = new T.OrthographicCamera(-1.06, 1.06, 1.06, -1.06, .1, 5.1), cT = new T.OrthographicCamera(-.95, .95, .95, -.95, .1, 3.6); cK.layers.set(6); cT.layers.set(6);
  const BIAS = new T.Matrix4().set(.5, 0, 0, .5, 0, .5, 0, .5, 0, 0, .5, .5, 0, 0, 0, 1), _c = v3(0, 0, 0), _d = v3(0, 0, 0), _ccol = new T.Color(), STAT = { frames: 0, calls: 0, tris: 0, sh: 0, last: null };
  const raw = R.render; let inPre = false, tick = 0, lastFig = null, lastCam = null;   /* raw = the game's own wrapped render (counters, program pinning) */
  const SV = [];
  function depthPass(fig, cam, rt) { const M = fig.userData.lkM; if (!M) return; for (let i = 0; i < M.length; i++) { SV[i] = M[i].material; M[i].material = dm; }
    R.setRenderTarget(rt); try { raw(fig, cam); STAT.sh++; } finally { for (let i = 0; i < M.length; i++) M[i].material = SV[i]; } }
  function shadows(fig, cam, both) { /* key and overhead alternate frame by frame (one extra pass a frame); a new figure or camera draws both */
    if (!rtK) { rtK = mkRT(1024); rtT = mkRT(512); U.uShK.value = rtK.texture; U.uShT.value = rtT.texture; }
    const fresh = both || fig !== lastFig || cam !== lastCam; lastFig = fig; lastCam = cam; tick++;
    const rt0 = R.getRenderTarget(), sc = R.getScissorTest(), ac = R.autoClear, ca = R.getClearAlpha(); R.getClearColor(_ccol); R.setScissorTest(false); R.autoClear = true; R.setClearColor(0xffffff, 1);
    try { fig.updateMatrixWorld(true); _c.setFromMatrixPosition(fig.matrixWorld); _c.y += .95;
      if (fresh || (tick & 1)) { _d.copy(U.uKeyD.value).transformDirection(cam.matrixWorld); cK.position.copy(_c).addScaledVector(_d, 2.6); cK.lookAt(_c); cK.updateMatrixWorld(true); depthPass(fig, cK, rtK); U.uMK.value.multiplyMatrices(BIAS, cK.projectionMatrix).multiply(cK.matrixWorldInverse); }
      if (fresh || !(tick & 1)) { cT.position.set(_c.x, _c.y + 1.7, _c.z); cT.up.set(0, 0, 1); cT.lookAt(_c); cT.updateMatrixWorld(true); depthPass(fig, cT, rtT); U.uMT.value.multiplyMatrices(BIAS, cT.projectionMatrix).multiply(cT.matrixWorldInverse); }
      U.uShOn.value = 1; } catch (e) { U.uShOn.value = 0; err('shadow', e); }
    finally { R.setRenderTarget(rt0); R.setScissorTest(sc); R.autoClear = ac; R.setClearColor(_ccol, ca); } }

  /* ---------- figures ---------- */
  const RMAPS = window.TOPS_LKRM || new WeakMap(), HDONE = new WeakSet(), BSZ = new WeakMap(), EYES = window.TOPS_LKEYES || {};
  function headAttr(o) { const g = o.geometry; if (HDONE.has(g)) return; HDONE.add(g); const n = g.attributes.position.count, a = new Float32Array(n), si = g.attributes.skinIndex, sw = g.attributes.skinWeight, bs = o.skeleton && o.skeleton.bones;
    if (si && sw && bs) { const H = bs.map(b => /Head/i.test(b.name) ? 1 : 0); for (let i = 0; i < n; i++) a[i] = H[si.getX(i)] * sw.getX(i) + H[si.getY(i)] * sw.getY(i) + H[si.getZ(i)] * sw.getZ(i) + H[si.getW(i)] * sw.getW(i); }
    g.setAttribute('aHd', new T.BufferAttribute(a, 1)); if (!g.boundingBox) g.computeBoundingBox(); }
  function mat(m, o, ck, H) { const k = /^hayden_skin/.test(m.name) ? 1 : /^hayden_hair/.test(m.name) ? 2 : /^hayden_cloth/.test(m.name) ? 3 : 0, rm = RMAPS.get(m.map), E = EYES[ck];
    const u = Object.assign({}, U, { uMap: { value: m.map }, uNrm: { value: m.normalMap || flatN }, uRgh: { value: rm || mid }, uHasRM: { value: rm ? 1 : 0 }, uCol: { value: v3(m.color.r, m.color.g, m.color.b) }, uKind: { value: k }, uNS: { value: m.normalMap ? 1.1 : 0 }, uBS: { value: 1.78 / H },
      uEyeA: { value: new T.Vector4(0, 0, 0, 0) }, uEyeB: { value: new T.Vector4(0, 0, 0, 0) }, uEyeX: { value: v3(0, 0, 1) } });
    if (E && k < 2 && Math.abs(H - E.h) < .004) { const q = 1.78 / H; u.uEyeA.value.set(E.a[0] * q, E.a[1] * q, E.a[2] * q, E.r * q); u.uEyeB.value.set(E.b[0] * q, E.b[1] * q, E.b[2] * q, E.r * q); u.uEyeX.value.fromArray(E.x); }
    const s = new T.ShaderMaterial({ vertexShader: VS, fragmentShader: FS, uniforms: u, skinning: true, side: m.side, fog: false, toneMapped: false }); s.name = 'lk ' + (m.name || 'figure'); s.map = m.map; s.color = m.color.clone(); s.userData.lk = 1; return s; }
  const flatN = new T.DataTexture(new Uint8Array([128, 128, 255, 255]), 1, 1, T.RGBAFormat); flatN.needsUpdate = true;
  function fig(f) { /* once per figure, straight after it is cloned (before darts and spares are hung on it) */ if (!f || !f.userData || f.userData.lk) return !!(f && f.userData && f.userData.lk);
    const M = []; let H = 0; f.traverse(o => { if (o.isSkinnedMesh && o.material && !Array.isArray(o.material) && o.material.map && o.geometry.attributes.uv) { headAttr(o); H = Math.max(H, o.geometry.boundingBox.max.y); M.push(o); } });
    f.userData.lk = M.length ? 1 : 0; if (!M.length) return false; const ck = f.userData.ck || (/(?:^|_)?([a-z]+)_Hips/.exec((M[0].skeleton.bones.find(b => /Hips$/.test(b.name)) || {}).name || '') || [])[1];
    M.forEach(o => { try { o.material = mat(o.material, o, ck, H); o.layers.enable(6); o.castShadow = false; } catch (e) { err('mat', e); } }); f.userData.lkM = M; f._trMats = []; f._trLit = null; return true; }

  /* ---------- rooms ---------- */
  const VEN = {}, SHX = [[0], [1], [2], [3]]; let cur = null, curT = -1;
  const imgOf = p => window.TOPS_S3IMG(p + '?v=' + (window.TOPS_BUILD || 'dev')).then(u => new Promise((ok, no) => { const im = new Image(); im.onload = () => ok(im); im.onerror = () => no(new Error('decode ' + p)); im.src = u; }));
  const tex = (im, wrap) => { const t = new T.Texture(im); t.minFilter = T.LinearMipmapLinearFilter; t.magFilter = T.LinearFilter; t.generateMipmaps = true; t.wrapS = wrap ? T.RepeatWrapping : T.ClampToEdgeWrapping; t.anisotropy = 1; t.needsUpdate = true; CX.keep(t); return t; };
  /* spherical harmonics of the env picture, in camera space (picture centre = straight ahead of the camera) */
  function shOf(cv, boost) { const w = 64, h = 32, c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(cv, 0, 0, w, h); const d = x.getImageData(0, 0, w, h).data, S = Array.from({ length: 9 }, () => [0, 0, 0]); let W = 0;
    const L = v => { v /= 255; return v <= .04045 ? v / 12.92 : Math.pow((v + .055) / 1.055, 2.4); };
    for (let j = 0; j < h; j++) { const el = (.5 - (j + .5) / h) * Math.PI, dw = Math.cos(el); for (let i = 0; i < w; i++) { const az = ((i + .5) / w - .5) * 2 * Math.PI, X = Math.sin(az) * Math.cos(el), Y = Math.sin(el), Z = -Math.cos(az) * Math.cos(el), o = (j * w + i) * 4; let r = L(d[o]), g = L(d[o + 1]), b = L(d[o + 2]); const l = .2126 * r + .7152 * g + .0722 * b, k = (1 + 2.5 * l * l) * dw; r *= k; g *= k; b *= k; W += dw;
      const B = [.282095, .488603 * Y, .488603 * Z, .488603 * X, 1.092548 * X * Y, 1.092548 * Y * Z, .315392 * (3 * Z * Z - 1), 1.092548 * X * Z, .546274 * (X * X - Y * Y)]; for (let q = 0; q < 9; q++) { S[q][0] += r * B[q]; S[q][1] += g * B[q]; S[q][2] += b * B[q]; } } }
    const n = 4 * Math.PI / W; return S.map(s => v3(s[0] * n, s[1] * n, s[2] * n)); }
  /* a stand-in room picture from a recipe: ceiling, walls and floor, a soft box where the key is, a glow where the rim is */
  function envPic(D) { const c = document.createElement('canvas'); c.width = 256; c.height = 128; const x = c.getContext('2d'), s = a => 'rgb(' + a.map(v => Math.round(255 * Math.pow(Math.min(1, v), 1 / 2.2))).join() + ')', g = x.createLinearGradient(0, 0, 0, 128); g.addColorStop(0, s(D.sky)); g.addColorStop(.42, s(D.mid)); g.addColorStop(.56, s(D.mid)); g.addColorStop(1, s(D.floor)); x.fillStyle = g; x.fillRect(0, 0, 256, 128);
    const blob = (dir, col, r, a) => { const l = Math.hypot(...dir), u = (Math.atan2(dir[0], -dir[2]) / (2 * Math.PI) + .5) * 256, w = (.5 - Math.asin(dir[1] / l) / Math.PI) * 128; [-256, 0, 256].forEach(o => { const q = x.createRadialGradient(u + o, w, 1, u + o, w, r); q.addColorStop(0, 'rgba(' + col.map(v => Math.round(255 * Math.min(1, v))).join() + ',' + a + ')'); q.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = q; x.fillRect(0, 0, 256, 128); }); };
    blob(D.key.dir, D.key.color, 26, .9); blob(D.rim.dir, D.rim.color, 20, .75); return c; }
  function mkVen(D) { const c = envPic(D); return { D, tex: {}, env: tex(c, true), sh: shOf(c), own: false }; }
  const dirOk = a => Array.isArray(a) && a.length === 3 && a.every(Number.isFinite) && Math.hypot(...a) > .01, lt = (a, b) => ({ dir: a && dirOk(a.dir) ? a.dir : b.dir, color: a && Array.isArray(a.color) ? a.color.map(Number) : b.color, intensity: a && Number.isFinite(a.intensity) ? a.intensity : b.intensity });
  function load(t) { t = clampT(t); if (VEN[t]) return VEN[t]; const k = KEYS[t], v = VEN[t] = mkVen(DEF[t]); v.n = 0; v.done = false; const got = [];
    const pic = (n, f) => imgOf(DIR + k + '_' + n + '.webp').then(im => { f(im); v.n++; }).catch(e => { got.push(n); });
    v.p = Promise.all([pic('pane', im => { v.tex.pane = tex(im); }), pic('oche', im => { v.tex.oche = tex(im); }), pic('walk', im => { v.tex.walk = tex(im); }), pic('env', im => { v.env = tex(im, true); v.sh = shOf(im); v.envOwn = true; }),
      fetch(DIR + k + '.json?v=' + (window.TOPS_BUILD || 'dev')).then(r => r.ok ? r.json() : null).then(j => { if (!j) return; const D = DEF[t]; v.D = Object.assign({}, D, j, { key: lt(j.key, D.key), rim: lt(j.rim, D.rim), fill: lt(j.fill, D.fill), shadow: Object.assign({}, D.shadow, j.shadow || {}) }); v.own = true; }).catch(() => {})]).then(() => { v.done = true; if (cur === v) use(v); return v; });
    return v; }
  let used = null; function use(v) { if (!v) return; const D = v.D, E = U; for (let i = 0; i < 9; i++) E.uSH.value[i].copy(v.sh[i]); E.uEnv.value = v.env; E.uEnvG.value = D.envGain == null ? 1 : D.envGain;
    const L = (d, c, l) => { d.value.set(l.dir[0], l.dir[1], l.dir[2]).normalize(); c.value.set(l.color[0], l.color[1], l.color[2]).multiplyScalar(l.intensity); }; L(E.uKeyD, E.uKeyC, D.key); L(E.uRimD, E.uRimC, D.rim); L(E.uFilD, E.uFilC, D.fill);
    E.uExp.value = D.exposure || 1; const hz = Math.max(0, Math.min(.35, D.haze || 0)), m = v.sh[0]; E.uHaze.value.set(m.x * .3, m.y * .3, m.z * .3, hz); used = v; }

  /* the plate, and the vignette over it: two quads that fill whatever camera draws them */
  const QV = 'varying vec2 vQ; void main(){vQ=uv; gl_Position=vec4(position.xy*2.,0.,1.);}';
  const PU = { uT: { value: white }, uA: { value: new T.Vector4(1, 1, .5, .5) }, uB: { value: 0 }, uG: { value: .16 }, uD: { value: 1 }, uTm: { value: 0 } };
  const PF = `precision highp float; varying vec2 vQ; uniform sampler2D uT; uniform vec4 uA; uniform float uB,uG,uD,uTm;
float ign(vec2 p){return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715))));}
void main(){vec2 q=vQ-.5,u=uA.zw+q*uA.xy; float r=dot(q,q); vec3 c=texture2D(uT,u,uB+r*1.6*step(.01,uB)).rgb; vec3 b=texture2DLodEXT(uT,u,5.).rgb;
  float l=max(b.r,max(b.g,b.b)); c+=b*b*smoothstep(.25,.9,l)*uG; float h=smoothstep(.72,1.,max(c.r,max(c.g,c.b))); c*=1.+h*.05*sin(uTm*1.9+floor(u.x*24.)*2.4+floor(u.y*18.)*1.7);
  gl_FragColor=vec4(c*uD+(ign(gl_FragCoord.xy)-.5)/255.,1.);}`;
  const quad = new T.PlaneGeometry(1, 1); const mk = (m, ro) => { const q = new T.Mesh(quad, m); q.renderOrder = ro; q.frustumCulled = false; q.visible = false; CX.keep(quad); CX.keep(m); CX.scene.add(q); return q; };
  const back = mk(new T.ShaderMaterial({ vertexShader: QV, fragmentShader: PF, uniforms: PU, depthTest: false, depthWrite: false, fog: false, toneMapped: false }), -1.1e4); back.name = 'lkBack';
  const VU = { uV: { value: new T.Vector4(.5, .5, 0, .5) } };
  const vig = mk(new T.ShaderMaterial({ vertexShader: QV, uniforms: VU, fragmentShader: `precision highp float; varying vec2 vQ; uniform vec4 uV; /* x edge strength, y foot strength, z foot height (0..1 of the pane under the dock), w width */ float ign(vec2 p){return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715))));}
void main(){vec2 q=(vQ-vec2(.5,.56))*vec2(1.,.9); float a=smoothstep(.10,.62,dot(q,q)*2.)*uV.x; float f=1.-smoothstep(uV.z,uV.z+uV.w,vQ.y); a=1.-(1.-a)*(1.-f*f*uV.y); gl_FragColor=vec4(.012,.013,.016,a+(ign(gl_FragCoord.xy)-.5)/255.);}`, transparent: true, depthTest: false, depthWrite: false, fog: false, toneMapped: false }), 1.1e4); vig.name = 'lkVig';
  /* the floor under the walk-on: the figure's real shadow from the key plus the soft dark under the shoes, in the venue's shadow colour */
  const FU = { uShK: U.uShK, uShT: U.uShT, uMK: U.uMK, uMT: U.uMT, uC: { value: new T.Vector4(0, 0, 0, .6) }, uO: { value: v3(0, 0, 0) } };
  const flo = new T.Mesh(new T.PlaneGeometry(3, 3).rotateX(-Math.PI / 2), new T.ShaderMaterial({ uniforms: FU, transparent: true, depthWrite: false, fog: false, toneMapped: false, vertexShader: 'varying vec4 vK,vT; varying vec2 vF; uniform mat4 uMK,uMT; void main(){vec4 w=modelMatrix*vec4(position,1.); vK=uMK*w; vT=uMT*vec4(w.xyz+vec3(0.,.02,0.),1.); vF=position.xz; gl_Position=projectionMatrix*viewMatrix*w;}',
    fragmentShader: `precision highp float; varying vec4 vK,vT; varying vec2 vF; uniform sampler2D uShK,uShT; uniform vec4 uC; float ign(vec2 p){return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715))));}
float dep(sampler2D s,vec2 u){return dot(texture2D(s,u),vec4(.9961089/16777216.,.9961089/65536.,.9961089/256.,.9961089));}
float occ(sampler2D s,vec3 c,float r,float a){if(c.x<.01||c.x>.99||c.y<.01||c.y>.99)return 0.;float k=0.;for(int i=0;i<16;i++){float f=float(i)+.5,q=sqrt(f/16.)*r,t=f*2.3999632+a;k+=step(dep(s,c.xy+vec2(cos(t),sin(t))*q),c.z-.004);}return k/16.;}
void main(){float a=ign(gl_FragCoord.xy)*6.28; float k=occ(uShK,vK.xyz,.03,a)*.8, t=occ(uShT,vT.xyz,.09,a); float f=1.-smoothstep(.5,1.45,length(vF)); gl_FragColor=vec4(uC.rgb,(1.-(1.-k)*(1.-t*.85))*uC.a*f);}` })); flo.renderOrder = -9e3; flo.frustumCulled = false; flo.visible = false; flo.name = 'lkFloor'; CX.scene.add(flo); CX.keep(flo.geometry); CX.keep(flo.material);

  const _sz = new T.Vector2(), _vp = new T.Vector4();
  function plate(t, asp, hid, zoom, ax, ay, blur, dim) { const im = t.image, pa = im.width / im.height, va = asp / (1 - hid), sx = pa > va ? va / pa : 1, sy = pa > va ? 1 : pa / va, z = 1.05 * zoom, now = RM ? 0 : performance.now() / 1000;
    const dx = Math.sin(now * .21) * .010 + Math.sin(now * .083) * .008, dy = Math.sin(now * .17 + 1.3) * .006, mx = Math.max(0, .5 - sx / z / 2), my = Math.max(0, .5 - sy / z / 2), kx = Math.max(-mx, Math.min(mx, (ax - .5) + dx)), ky = Math.max(-my, Math.min(my, (ay - .5) + dy));
    /* the part of the viewport above the dock gets the whole plate; what is under the dock just continues it */
    const Ax = sx / z, Ay = sy / z / (1 - hid), cy = .5 + ky - hid * .5 * Ay; PU.uT.value = t; PU.uA.value.set(Ax, Ay, .5 + kx, cy); PU.uB.value = blur; PU.uD.value = dim; PU.uTm.value = now % 1000; U.uBg.value = t; U.uBgA.value.copy(PU.uA.value); }
  function pre(c) { const st = CX.S(), tr = clampT(CX.tier()); if (tr !== curT || !cur) { const o = cur; curT = tr; cur = load(tr); if (o && o !== cur) for (const k in o.tex) o.tex[k].dispose();/* one room on the GPU at a time */ } if (used !== cur) use(cur);
    const sb = CX.back(), v = cur, face = c === CX.faceCam, brd = c === CX.boardCam; back.visible = vig.visible = flo.visible = false; const old = !!(sb && CX.oldHas()); if (sb) sb.visible = old;
    CX.blobs().forEach(HIDE);
    if (brd) { const t = v.tex.oche || v.tex.pane; if (t) { plate(t, c.aspect, 0, 1, .5, .6, 4, .42); back.visible = true; if (sb) sb.visible = false; } return; }
    let f = null; const op = CX.opp(), fp = CX.fp(), me = CX.me(); if (face) f = op && op.visible && !op.userData.waiting ? op : fp && fp.visible ? fp : op && op.visible ? op : null; else f = me && me.visible ? me : op && op.visible ? op : null;
    R.getCurrentViewport(_vp); const H = face ? CX.hid() : 0;
    if (face && v.wU) { v.wU = false; if (v.tex.walk && v.tex.pane) v.tex.walk.dispose(); }   /* the walk-on picture leaves the GPU once the match is on */
    const t = face ? (f === op && op ? v.tex.oche || v.tex.pane : v.tex.pane || v.tex.walk) : (v.tex.walk || v.tex.oche);
    if (t) { const oc = t === v.tex.oche; if (t === v.tex.walk) v.wU = true; plate(t, c.aspect, H, face ? 1 + (CX.fov0(c) / c.fov - 1) * .5 : 1, .5, face && oc ? .56 : .5, face && oc ? 2.2 : 0, 1); back.visible = true; if (sb) sb.visible = false; U.uWrap.value = .5; } else U.uWrap.value = 0;
    U.uBgR.value.set(_vp.x, _vp.y, _vp.z, _vp.w); const walk = !face && !!window.TOPS_WALKFULL;
    if (face || walk) { vig.visible = true; VU.uV.value.set(face ? .62 : .5, face ? .85 : .7, H, face ? .20 : .22); }
    if (f && f.userData.lk) { shadows(f, c, false); if (!face && f === me) { flo.visible = true; flo.position.set(f.position.x, .004, f.position.z); const s = v.D.shadow; FU.uC.value.set(s.color[0], s.color[1], s.color[2], Math.min(.9, s.opacity * 1.15)); } } else U.uShOn.value = 0; }
  const HIDE = m => { m.visible = false; };
  R.render = function (s, c) { if (s !== CX.scene || inPre) return raw(s, c); inPre = true; try { pre(c); } catch (e) { err('pre', e); } finally { inPre = false; } const r = raw(s, c); if (window.TOPS_DEBUGHOOKS) { const i = R.info.render; if (c === CX.faceCam) { STAT.last = { calls: i.calls, tris: i.triangles, dpr: R.getPixelRatio() }; STAT.frames++; } } if (c === CX.faceCam) pace(); return r; };

  /* ---------- render scale: start sharp, step down when the frames say so (never mid-throw) ---------- */
  const PRS = [2.25, 1.85, 1.5]; let pi = 0, pn = 0, slow = 0, pt = 0; const phone = innerWidth <= 700;
  if (phone && !(window.TOPS_q20has && TOPS_q20has('dpr1'))) { R.setPixelRatio(Math.min(PRS[0], devicePixelRatio || 1)); CX.resize(); }
  function pace() { if (!phone || pi >= PRS.length - 1) return; const n = performance.now(), d = n - pt; pt = n; if (d > 250 || d <= 0) return; pn++; if (d > 21) slow++; if (pn < 150) return; const bad = slow / pn > .4; pn = slow = 0; if (bad && !(navigator.webdriver) && !CX.busy()) { pi++; const v = Math.min(PRS[pi], devicePixelRatio || 1); if (v < R.getPixelRatio()) { R.setPixelRatio(v); CX.resize(); } } }

  /* ---------- portraits, hero, home still: a studio with the same shader; returns a canvas (transparent unless bg) ---------- */
  let studio = null, shRT = null; const SHB = {};
  function shot(f, sc, cam, W, H, bg, ss) { const SS = ss || 2, w = W * SS, h = H * SS, keep = used; if (!studio) studio = mkVen(STUDIO); use(studio); const wr = U.uWrap.value; U.uWrap.value = 0;
    const rt = shRT = shRT || new T.WebGLRenderTarget(w, h, { depthBuffer: true, stencilBuffer: false, encoding: T.sRGBEncoding }); if (rt.width !== w || rt.height !== h) rt.setSize(w, h); const rt0 = R.getRenderTarget(), ca = R.getClearAlpha(), cc = R.getClearColor(new T.Color()), b0 = sc.background, buf = SHB[w + 'x' + h] || (SHB[w + 'x' + h] = new Uint8Array(w * h * 4));
    try { cam.updateMatrixWorld(true); if (f.userData.lk) shadows(f, cam, true); else U.uShOn.value = 0; sc.background = null; R.setRenderTarget(rt); R.setClearColor(0, 0); R.clear(); raw(sc, cam); R.readRenderTargetPixels(rt, 0, 0, w, h, buf); }
    finally { sc.background = b0; R.setRenderTarget(rt0); R.setClearColor(cc, ca); U.uWrap.value = wr; lastFig = null; if (keep) use(keep); }
    const c0 = document.createElement('canvas'); c0.width = w; c0.height = h; const x0 = c0.getContext('2d'), id = x0.createImageData(w, h); for (let y = 0; y < h; y++) id.data.set(buf.subarray((h - 1 - y) * w * 4, (h - y) * w * 4), y * w * 4); x0.putImageData(id, 0, 0);
    const c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d'); if (bg) { const g = x.createRadialGradient(W * .42, H * .38, W * .05, W * .5, H * .5, W * .75); g.addColorStop(0, '#3a3d44'); g.addColorStop(.55, '#1b1d22'); g.addColorStop(1, '#0b0c0e'); x.fillStyle = g; x.fillRect(0, 0, W, H); } x.imageSmoothingQuality = 'high'; x.drawImage(c0, 0, 0, W, H); return c; }

  window.TOPS_LIT = { on: true, fig, shot, load, U, DEF, STUDIO, stat: () => Object.assign({}, STAT, { err: window.TOPS_LIT_ERR || [], ven: cur && { n: cur.n, own: cur.own, env: !!cur.envOwn, done: cur.done }, tier: curT }), has: t => { const v = VEN[clampT(t)]; return !!(v && (v.tex.walk || v.tex.pane || v.tex.oche)); }, ready: t => load(t).p };
  try { CX.figs().forEach(f => { if (f && f._trMats) fig(f); }); } catch (e) { err('figs', e); }
})();
