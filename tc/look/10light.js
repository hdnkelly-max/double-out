/* S5 LOOK: LIGHT (24 Dec, branch look-light). The people stand IN the room.
   What it does (only while window.TOPS_LOOK; ?look=0 = today's output):
   1. Rooms: s4/look/venues/<key>_{walk,oche,pane}.webp, <key>_env.webp, <key>.json (key = pub club opens dpnz tt tc palace). Drawn as a quad fixed to the camera, cover-fitted to the
      viewport it is drawn in (not the canvas), with a slow drift, a little glow from the plate's own lamps and a focus falloff. A venue with files missing keeps today's painted plate and gets
      the light recipe in DEF below.
   2. Figures: one ShaderMaterial for every Tripo figure (player, opponent, walk-on, portraits, hero, home). Room light = 9 SH coefficients read once from the env picture plus one mip-mapped
      lookup for reflections; one key, one rim, one fill (all in camera space, as the venue json gives them); two small depth maps of the figure itself (from the key, and from straight above for
      the soft occlusion under chin, jaw and arms). No scene light reaches it, so a venue rebuild never re-links it.
   3. Living rooms (docs/look/TECHNIQUES.md 1): <key>_<view>_a / _b light layers added in linear light, _d depth for a small parallax, _f a card in front of the player; TOPS_ROOM.pulse(group, amount, ms).
   4. Final pass: pane and walk-on are drawn into a 4x multisampled target, then ONE pass does bloom (quarter size, practical lights only: skin writes alpha 0 and is left out), the venue's 3D LUT, corner
      softness, vignette and grain.
   5. Render scale 2.25 device px per CSS px on a phone (was 1.5), capped by TOPS_QUALITY.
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
    { envGain: 1, key: { dir: [-.5, .68, .54], color: [1, .95, .88], intensity: 2.7 }, rim: { dir: [.75, .45, -.5], color: [1, .10, .07], intensity: 2.6 }, fill: { dir: [.8, .1, .6], color: [.45, .6, 1], intensity: .32 }, shadow: { color: [.03, .015, .02], opacity: .65 }, exposure: 1, haze: .07, sky: [.13, .14, .19], mid: [.13, .10, .13], floor: [.08, .06, .06] }
  ];
  /* portraits (avatars, title, locker, home): the same shader in a small studio, a warm key and a cool edge, so a face reads at 40 px */
  const STUDIO = { envGain: 1, key: { dir: [-.5, .55, .67], color: [1, .9, .77], intensity: 2.5 }, rim: { dir: [.8, .4, -.45], color: [.72, .85, 1], intensity: 2.4 }, fill: { dir: [.85, .05, .5], color: [.62, .72, .9], intensity: .45 }, shadow: { color: [0, 0, 0], opacity: .5 }, exposure: 1.04, haze: 0, sky: [.42, .42, .44], mid: [.24, .23, .24], floor: [.12, .1, .09] };

  /* ---------- uniforms every figure shares ---------- */
  const v3 = (a, b, c) => new V3(a, b, c), white = new T.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1, T.RGBAFormat); white.needsUpdate = true;
  const black = new T.DataTexture(new Uint8Array([0, 0, 0, 255]), 1, 1, T.RGBAFormat); black.needsUpdate = true;
  const mid = new T.DataTexture(new Uint8Array([0, 200, 0, 255]), 1, 1, T.RGBAFormat); mid.needsUpdate = true;
  const U = { uSH: { value: Array.from({ length: 9 }, () => v3(0, 0, 0)) }, uEnv: { value: white }, uEnvG: { value: 1 }, uKeyD: { value: v3(-.5, .7, .5) }, uKeyC: { value: v3(1, 1, 1) }, uRimD: { value: v3(.7, .5, -.5) }, uRimC: { value: v3(1, 1, 1) },
    uFilD: { value: v3(.8, .1, .6) }, uFilC: { value: v3(0, 0, 0) }, uRm2D: { value: v3(-.7, .5, -.5) }, uRm2C: { value: v3(0, 0, 0) }, uExp: { value: 1 }, uHaze: { value: new T.Vector4(0, 0, 0, 0) }, uShK: { value: white }, uShT: { value: white }, uMK: { value: new T.Matrix4() }, uMT: { value: new T.Matrix4() }, uShOn: { value: 0 }, uFull: { value: 0 },
    uBg: { value: white }, uBgA: { value: new T.Vector4(1, 1, 0, 0) }, uBgR: { value: new T.Vector4(0, 0, 1, 1) }, uWrap: { value: 0 }, uAl: { value: 0 }, uFade: { value: 1 } };

  const VS = `
centroid varying vec2 vUv; centroid varying vec3 vN; varying vec3 vP, vB, vBn; varying vec4 vSK, vST; varying vec3 vHd;
uniform mat4 uMK, uMT; uniform float uBS; attribute vec3 aHd; attribute float aBr; varying float vBr;
#include <common>
#include <skinning_pars_vertex>
void main(){
  vUv = uv; vHd = aHd; vBr = aBr; vB = position*uBS; vBn = normal;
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
centroid varying vec2 vUv; centroid varying vec3 vN; varying vec3 vP, vB, vBn; varying vec4 vSK, vST; varying vec3 vHd; varying float vBr;
uniform sampler2D uMap, uNrm, uRgh, uMsk, uEnv, uShK, uShT, uBg; uniform vec3 uCol; uniform float uKind, uHasRM, uHasM, uNS;
uniform vec3 uSH[9]; uniform vec3 uKeyD, uKeyC, uRimD, uRimC, uFilD, uFilC, uRm2D, uRm2C; uniform float uEnvG, uExp, uShOn, uWrap, uAl, uFade; uniform vec4 uHaze, uBgA, uBgR; uniform vec4 uEyeA, uEyeB; uniform vec3 uEyeX; uniform float uJaw;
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
/* 25 Dec (look-perf): four taps on the rim first; where they agree the point is plainly lit or plainly dark and the other 20 are skipped. Only the soft edge pays for all of them */
uniform float uFull; float pcf(sampler2D s,vec3 c,float r,float soft,float a){if(c.x<.01||c.x>.99||c.y<.01||c.y>.99)return 1.;float k=0.;if(uFull<.5){for(int i=0;i<4;i++){float t=float(i)*1.5708+a;k+=sat((dep(s,c.xy+vec2(cos(t),sin(t))*r*.95)-c.z)/soft+1.);}if(k<.001)return 0.;if(k>3.999)return 1.;k=0.;}for(int i=0;i<24;i++){float f=float(i)+.5,q=sqrt(f/24.)*r,t=f*2.3999632+a;k+=sat((dep(s,c.xy+vec2(cos(t),sin(t))*q)-c.z)/soft+1.);}return smoothstep(0.,1.,k/24.);}
/* from above: the nearer the thing overhead, the darker; a head half a metre up barely dims the belt */
float pct(sampler2D s,vec3 c,float r,float a){if(c.x<.01||c.x>.99||c.y<.01||c.y>.99)return 1.;float k=0.;if(uFull<.5){for(int i=0;i<4;i++){float t=float(i)*1.5708+a,z=c.z-dep(s,c.xy+vec2(cos(t),sin(t))*r*.9);k+=max(sat(1.-z/.022),sat(z*3.5/1.15-.10));}if(k>3.999)return 1.;k=0.;}for(int i=0;i<16;i++){float f=float(i)+.5,q=sqrt(f/16.)*r,t=f*2.3999632+a,z=c.z-dep(s,c.xy+vec2(cos(t),sin(t))*q);k+=max(sat(1.-z/.022),sat(z*3.5/1.15-.10));}return k/16.;}
float ggx(vec3 N,vec3 V,vec3 L,float r){vec3 H=normalize(V+L);float nh=sat(dot(N,H)),nv=sat(dot(N,V))+1e-3,nl=sat(dot(N,L)),a=r*r,a2=a*a,d=nh*nh*(a2-1.)+1.;float vis=.5/mix(2.*nl*nv,nl+nv,a);return a2/(PI*d*d)*vis*nl;}
vec3 perturb(vec3 N,vec2 m){vec3 q0=dFdx(vP),q1=dFdy(vP);vec2 s0=dFdx(vUv),s1=dFdy(vUv);vec3 a=cross(q1,N),b=cross(N,q0);vec3 t=a*s0.x+b*s1.x,bt=a*s0.y+b*s1.y;float dt=max(dot(t,t),dot(bt,bt));float s=dt==0.?0.:inversesqrt(dt);return normalize(t*(m.x*s)+bt*(m.y*s)+N);}
void main(){
  if(uFade<.999&&fract(ign(gl_FragCoord.xy)+.37)>uFade) discard;   /* a figure that has just loaded dissolves in over a third of a second */
  vec4 tx=texture2D(uMap,vUv); vec3 s=tx.rgb; float mx=max(s.r,max(s.g,s.b)),mn=min(s.r,min(s.g,s.b)),ch=(mx-mn)/max(mx,.02);
  /* what this pixel is: a recoloured shirt carries alpha 250 (castgTint), otherwise by colour; the player's own thresholds */
  float dyed=step(tx.a,.992), warm=step(s.b,s.g+.03)*step(s.g,s.r+.01);
  float skin=smoothstep(.20,.34,ch)*warm*smoothstep(.10,.24,mx)*(1.-dyed);
  if(uKind>.5) skin=smoothstep(.12,.26,ch)*warm*smoothstep(.50,.68,mx);   /* the player: pale skin against brown hair, and his three materials do not follow the parts (half the quiff is in the skin one) */
  vec4 mk=vec4(0.); vec3 orm=vec3(1.,.72,0.); if(uHasRM>.5) orm=texture2D(uRgh,vUv).rgb; float eyeM=0.;
  if(uHasM>.5){mk=texture2D(uMsk,vUv); skin=mk.r; eyeM=orm.b;} else skin*=mix(smoothstep(.60,.74,mx),1.,smoothstep(.12,.45,vBr));   /* a burgundy shirt has skin's colours: below the neck only a bright, real skin tone counts */
  float hair=(1.-skin)*smoothstep(.35,.75,vHd.x)*(1.-dyed), cloth=sat(1.-skin-hair);
  vec3 alb=toLin(s)*uCol; float aL=lum(alb);
  vec3 N=normalize(vN); vec3 nm=texture2D(uNrm,vUv).xyz*2.-1.; N=perturb(N,nm.xy*uNS*mix(1.,.45,vHd.x*step(vB.y,uJaw)*step(s.r,.62)));
  vec3 Ng=normalize(vN),V=normalize(-vP); if(dot(Ng,V)<0.){N=-N;Ng=-Ng;}
  /* close detail, faded out before it can shimmer: a knit on cloth, mottling and pores on skin */
  vec3 an=abs(vBn); vec2 p=an.x>an.z?(an.y>an.x?vB.xz:vB.zy):(an.y>an.z?vB.xz:vB.xy); float px=length(fwidth(p)); float kf=(1.-smoothstep(.0011,.0026,px))*cloth*(uHasM>.5?.35:1.);
  vec2 kp=p*vec2(1150.,980.); kp.x+=step(1.,mod(kp.y/3.14159,2.))*1.5708; float knit=sin(kp.x)*sin(kp.y);
  float mot=vn(vB*46.)*.6+vn(vB*140.)*.4, fine=vn(vB*900.);
  alb*=mix(1.,.90+.13*knit*kf+.16*vn(vB*34.),cloth);
  float dk=cloth*(1.-smoothstep(.02,.10,aL))*(1.-smoothstep(.18,.42,ch)); alb=mix(alb,vec3(lum(max(alb,vec3(.010))))*vec3(1.,1.,1.02)*.62+vec3(.0012),dk);   /* a black polo is dark grey cotton, not a hole */
  vec3 sk=alb; float g=lum(sk); sk=mix(vec3(g),sk,(uHasM>.5?.80:.93)-.30*sat((ch-.46)*2.4)); if(uHasM>.5) sk*=mix(vec3(1.),vec3(.95,1.15,1.14),.25+.75*smoothstep(.20,.42,ch));   /* the rebuilt pictures are a little red: this brings a lit cheek to the art direction's (205,165,140) */ sk*=mix(vec3(1.),vec3(1.05,.955,.94),(mot-.45)*1.3); alb=mix(alb,max(sk,vec3(0.)),skin); if(uKind>.5&&uHasM<.5) alb*=1.-.22*hair*smoothstep(.22,.55,aL)*vHd.x;   /* the silver in the beard: hair, not paint */
  float rm=orm.g;
  float rough=uHasM>.5?clamp(rm+(fine-.5)*.08*skin,.07,.95):mix(mix(.86,.43,hair),clamp(mix(.47,mix(.40,.52,rm),uHasRM*.75)+(mot-.5)*.16+(fine-.5)*.10*(1.-smoothstep(.0006,.0018,px)),.2,.75),skin);
  if(uHasRM>.5&&uHasM<.5) rough=mix(rough,.16,smoothstep(.34,.16,rm)*vHd.x);     /* wet eyes and lips are in the roughness picture */
  float nv=max(dot(N,V),.06), fr=pow(1.-nv,5.);
  /* the figure's own shadow, and the soft occlusion from above */
  float a=ign(gl_FragCoord.xy)*.35, sh=1., ao=1., thin=0.;
  if(uShOn>.5){ sh=pcf(uShK,vSK.xyz,.0105,.005,a); thin=exp(-max(vSK.z-dep(uShK,vSK.xy),0.)*5./.011); ao=pct(uShT,vST.xyz,.062,a+1.7); }
  float cav=vHd.z*(1.-hair*.5), aoA=mix(mix(.22,.34,skin),1.,ao)*(uHasM>.5?mix(1.,orm.r,.85):1.-.5*cav); if(hair>.01){float st=vn(vec3(vB.x*160.,vB.y*26.,vB.z*160.)); float hg=lum(alb); alb=mix(alb,max(mix(vec3(hg),alb,uHasM>.5?1.04:1.35),vec3(0.))*mix(.90,uHasM>.5?1.16:1.34,st)*mix(.90,uHasM>.5?1.12:1.22,sat(.55+.6*N.y-cav)),hair*.85);}
  vec3 aoC=pow(vec3(aoA),mix(vec3(1.),vec3(.78,1.05,1.14),skin));
  vec3 L=uKeyD; float nl=dot(N,L), ng=dot(Ng,L);
  /* skin: light wraps past the terminator, most in red; the shadow edge warms the same way */
  float cv=uHasM>.5?sat(mk.g*1.7):vHd.y; vec3 w=mix(vec3(.05),mix(vec3(.10,.06,.045),vec3(.30,.15,.10),cv),skin); vec3 Ns=N; if(uHasM>.5&&skin>.01) Ns=perturb(Ng,(texture2D(uNrm,vUv,2.6).xy*2.-1.)*uNS); float ns=dot(Ns,L); vec3 nx=vec3(mix(nl,ns,skin*.85),mix(nl,ns,skin*.4),nl);   /* red light travels furthest under the skin, so it sees the softest version of the pores */ vec3 kd=sat3((nx+w)/(1.+w));
  float sx=sat((ng+.2)/1.2), sr=mix(.18,.34,cv); kd+=skin*sh*vec3(.07,.012,.0)*smoothstep(0.,sr,sx)*smoothstep(sr*2.,sr,sx);
  vec3 thr=skin*vec3(1.,.22,.10)*thin*smoothstep(.02,-.4,ng)*(uHasM>.5?mk.b*1.6:smoothstep(.45,.95,cv));   /* ears, nostrils, fingertips: not the cheek */
  vec3 shC=mix(vec3(sh),pow(vec3(sh),vec3(.86,1.,1.05)),skin);
  float fl=sat((dot(N,uFilD)+.4)/1.4), rl=sat(dot(N,uRimD)*.9+.1), edge=pow(1.-max(nv,.12),2.2);
  /* the edge light: only the edge, and on skin mostly the skin's own colour, so blue never turns a brown arm grey */
  vec3 rmT=(uRimC*rl+uRm2C*sat(dot(N,uRm2D)*.9+.1)); rmT*=1.-.8*hair*vHd.x*step(vB.y,uJaw);   /* no edge light in a beard: every hair would catch it and fray the jaw */ rmT=mix(rmT,lum(rmT)*mix(vec3(1.),alb/max(lum(alb),.02),.55),.72*skin)*mix(.05+.95*edge,pow(1.-nv,4.)*1.15,skin);
  vec3 E=irr(N)*uEnvG*mix(.78,.70,skin);
  vec3 dif=E*(1./PI)*aoC*(1.-.35*dk) + uKeyC*(kd*shC+thr*.25) + uFilC*fl*aoA + rmT*mix(1.,ao,.5)*.8;
  dif*=mix(vec3(1.),mix(vec3(1.05,.99,.94),vec3(1.),sat(kd.g*sh*1.6)),skin);   /* shadow skin keeps its blood: light bounced off skin, not grey */
  vec3 col=alb*dif;
  /* reflections */
  float f0=mix(mix(.026,.036,hair),.034,skin); vec3 Rf=reflect(-V,N); float lod=clamp(1.+rough*7.,0.,7.5);
  vec3 er=envS(Rf,lod)*uEnvG; float fE=f0+(max(1.-rough,f0)-f0)*fr; col+=er*fE*mix(1.,aoA,.8)*mix(.75,1.2,skin);
  col+=uKeyC*PI*mix(.32,.25,skin)*shC*f0*min(ggx(N,V,L,rough)*mix(.5,1.,skin)+skin*.5*ggx(N,V,L,rough*.62),3.);
  col+=uRimC*PI*.05*(1.-.6*hair-.75*skin)*ggx(N,V,normalize(uRimD+vec3(0.,0.,.0)),max(rough,.38))*mix(.6,1.,skin);
  /* hair: a soft band across the strands */
  vec3 tg=normalize(cross(N,normalize(cross(vec3(0.,1.,0.)+N*.01,N)))); float th=dot(tg,normalize(V+L)); col+=hair*uKeyC*shC*(alb*1.25+.004)*(pow(sat(1.-th*th),60.)*.55+pow(sat(1.-th*th),10.)*.22)*sat(nl+.35);
  /* cloth: the fibre fuzz that lifts a dark shirt off the background */
  col+=cloth*pow(1.-nv,2.6)*(E*(1./PI)*aoA+uKeyC*sat(nl+.3)*shC*.35+uRimC*rl*.4)*mix(alb,vec3(aL*.5+.030),.7)*1.15;
  /* the room's own light bleeding round the outline */
  if(uWrap>.001){vec2 q=(gl_FragCoord.xy-uBgR.xy)/uBgR.zw; vec3 b=texture2DLodEXT(uBg,uBgA.zw+(q-.5)*uBgA.xy,4.6).rgb; b=b*b; col+=b*pow(1.-nv,3.2)*uWrap*mix(1.,.7,cloth);}
  /* eyes: the upper lid's shadow on the ball, a wet surface, one crisp soft-box and a faint return from the fill side */
  if(uEyeA.w>0.){vec3 rt=normalize(cross(vec3(0.,1.,0.),uEyeX)); float sd=sign(-L.x); for(int i=0;i<2;i++){vec4 e=i==0?uEyeA:uEyeB; vec3 d=vB-e.xyz; vec2 c=vec2(dot(d,rt),d.y)/e.w; float fz=1.-smoothstep(.8,1.4,abs(dot(d,uEyeX))/e.w*.5), in_=(1.-smoothstep(.85,1.05,length(c*vec2(.55,.95))))*fz*(1.-skin); if(uHasM>.5) in_=eyeM*fz*step(length(c),2.4);
      if(in_>.001){col*=mix(1.,mix(1.05,.42,smoothstep(.05,.95,c.y+.12)),in_); float aa=fwidth(c.x)+.03; vec2 b=abs(c-vec2(-sd*.30,.26))-vec2(.17,.12); float bx=length(max(b,0.))-.06; float hl=(1.-smoothstep(-aa,aa,bx)); vec2 b2=c-vec2(sd*.42,-.36); hl+=.16*(1.-smoothstep(.10,.30,length(b2))); col+=in_*hl*uKeyC*.55*(sh*.5+.5);} } }
  col*=uExp; col=mix(col,uHaze.rgb,uHaze.a);
  /* grade: a touch of contrast about middle grey, then roll the brightest channel into the shoulder and let only the very top bleach */
  col=pow(max(col,vec3(0.))/.18,vec3(1.06))*.18; float pk=max(col.r,max(col.g,col.b)); float kn=mix(.62,.46,skin),tp=mix(1.,.68,skin); if(pk>kn){float d=tp-kn,np=tp-d*d/(pk+d-kn); col*=np/pk; col=mix(col,vec3(np),(1.-1./(.12*(pk-np)+1.))*(1.-skin*.6));}   /* lit skin tops out near 215 sRGB */
  gl_FragColor=vec4(toS(col)+(ign(gl_FragCoord.xy+17.)-.5)/255.,mix(1.,1.-max(skin,hair),uAl));
}`;

  /* ---------- the figure's own two depth maps ---------- */
  const DV = `#include <common>\n#include <skinning_pars_vertex>\nvoid main(){\n#include <skinbase_vertex>\n#include <begin_vertex>\n#include <skinning_vertex>\n#include <project_vertex>\n}`;
  const DF = `precision highp float; void main(){float v=gl_FragCoord.z*.9999; vec4 r=vec4(fract(v*vec3(16777216.,65536.,256.)),v); r.yzw-=r.xyz*(1./256.); gl_FragColor=r*(256./255.);}`;
  const dm = new T.ShaderMaterial({ vertexShader: DV, fragmentShader: DF, skinning: true, side: T.DoubleSide, fog: false, toneMapped: false }); dm.name = 'lk depth';
  const mkRT = n => { const r = new T.WebGLRenderTarget(n, n, { minFilter: T.NearestFilter, magFilter: T.NearestFilter, depthBuffer: true, stencilBuffer: false }); r.texture.generateMipmaps = false; return r; };
let shEvery = 1, skip = false, shN = 1024, rtK = null, rtT = null; const cK = new T.OrthographicCamera(-1.06, 1.06, 1.06, -1.06, .1, 5.1), cT = new T.OrthographicCamera(-.95, .95, .95, -.95, .1, 3.6); cK.layers.set(6); cT.layers.set(6);
  const BIAS = new T.Matrix4().set(.5, 0, 0, .5, 0, .5, 0, .5, 0, 0, .5, .5, 0, 0, 0, 1), _c = v3(0, 0, 0), _d = v3(0, 0, 0), _ccol = new T.Color(), STAT = { frames: 0, calls: 0, tris: 0, sh: 0, last: null };
  const raw = R.render; let inPre = false, tick = 0, lastFig = null, lastCam = null;   /* raw = the game's own wrapped render (counters, program pinning) */
  const SV = [];
  function depthPass(fig, cam, rt) { const M = fig.userData.lkM; if (!M) return; for (let i = 0; i < M.length; i++) { SV[i] = M[i].material; M[i].material = dm; }
    R.setRenderTarget(rt); try { raw(fig, cam); STAT.sh++; } finally { for (let i = 0; i < M.length; i++) M[i].material = SV[i]; } }
  function shadows(fig, cam, both) { /* key and overhead alternate frame by frame (one extra pass a frame); a new figure or camera draws both */
    if (!rtK) { rtK = mkRT(shN); rtT = mkRT(shN / 2); U.uShK.value = rtK.texture; U.uShT.value = rtT.texture; }
    const st_ = !both && CX.S && CX.S(), idle = shEvery > 1 && !both && st_ && !st_.busy && !st_.pulling, fresh = both || fig !== lastFig || cam !== lastCam; lastFig = fig; lastCam = cam; if (idle && !fresh && (skip = !skip)) return; tick++;   /* standing still between darts, every second frame keeps the last shadow */
    const rt0 = R.getRenderTarget(), sc = R.getScissorTest(), ac = R.autoClear, ca = R.getClearAlpha(); R.getClearColor(_ccol); R.setScissorTest(false); R.autoClear = true; R.setClearColor(0xffffff, 1);
    try { fig.updateMatrixWorld(true); _c.setFromMatrixPosition(fig.matrixWorld); _c.y += .95;
      if (fresh || (tick & 1)) { _d.copy(U.uKeyD.value).transformDirection(cam.matrixWorld); cK.position.copy(_c).addScaledVector(_d, 2.6); cK.lookAt(_c); cK.updateMatrixWorld(true); depthPass(fig, cK, rtK); U.uMK.value.multiplyMatrices(BIAS, cK.projectionMatrix).multiply(cK.matrixWorldInverse); }
      if (fresh || !(tick & 1)) { cT.position.set(_c.x, _c.y + 1.7, _c.z); cT.up.set(0, 0, 1); cT.lookAt(_c); cT.updateMatrixWorld(true); depthPass(fig, cT, rtT); U.uMT.value.multiplyMatrices(BIAS, cT.projectionMatrix).multiply(cT.matrixWorldInverse); }
      U.uShOn.value = 1; } catch (e) { U.uShOn.value = 0; err('shadow', e); }
    finally { R.setRenderTarget(rt0); R.setScissorTest(sc); R.autoClear = ac; R.setClearColor(_ccol, ca); } }

  /* ---------- figures ---------- */
  const RMAPS = window.TOPS_LKRM || new WeakMap(), HDONE = new WeakSet(), BSZ = new WeakMap(), /* iris centres in each model's own bind space, found once from the texture (h = model height: a changed mesh of another height gets none); x = the way the face looks, r = iris radius */
    EYES = {hayden:{h:0.9811,x:[0,0,1],a:[-0.0435,0.7973,0.0953],b:[0.0462,0.7973,0.0954],r:0.0084},taroha:{h:0.9791,x:[0,0,1],a:[-0.0656,0.8356,0.1107],b:[0.0133,0.8356,0.1299],r:0.0084},tbenrobb:{h:1,x:[1,0,0],a:[0.0887,0.8326,0.0452],b:[0.0892,0.8335,-0.0434],r:0.0086},tbigmal:{h:0.998,x:[1,0,0],a:[0.1045,0.8536,0.0497],b:[0.1035,0.8563,-0.0515],r:0.0086},tblair:{h:1,x:[1,0,0],a:[0.0975,0.8163,0.0416],b:[0.0969,0.8163,-0.0443],r:0.0086},tcody:{h:1,x:[1,0,0],a:[0.0898,0.8299,0.0407],b:[0.0921,0.8308,-0.0425],r:0.0086},tdave:{h:0.998,x:[0,0,1],a:[-0.0451,0.8283,0.1082],b:[0.0451,0.8283,0.1083],r:0.0086},tdavid:{h:0.9798,x:[0,0,1],a:[-0.0505,0.7972,0.0974],b:[0.0479,0.8052,0.0981],r:0.0084},tfallon:{h:1,x:[1,0,0],a:[0.0922,0.8498,0.0443],b:[0.0911,0.8507,-0.047],r:0.0086},tgaz:{h:0.998,x:[0,0,1],a:[-0.0524,0.8662,0.1189],b:[0.0551,0.8653,0.1189],r:0.0086},tgene:{h:1,x:[1,0,0],a:[0.0886,0.82,0.0461],b:[0.0898,0.8218,-0.0407],r:0.0086},tgraham:{h:0.9765,x:[0,0,1],a:[-0.038,0.8528,0.088],b:[0.0442,0.8528,0.088],r:0.0084},thaupai:{h:1,x:[1,0,0],a:[0.0972,0.8471,0.0425],b:[0.0966,0.848,-0.0507],r:0.0086},thone:{h:1,x:[1,0,0],a:[0.1014,0.8344,0.0498],b:[0.1017,0.8335,-0.047],r:0.0086},tjonny:{h:1,x:[1,0,0],a:[0.0964,0.8525,0.038],b:[0.096,0.8507,-0.048],r:0.0086},tjosh:{h:1,x:[1,0,0],a:[0.089,0.8408,0.0443],b:[0.0877,0.8417,-0.0452],r:0.0086},tkane:{h:1,x:[1,0,0],a:[0.0964,0.858,0.0362],b:[0.0956,0.8616,-0.0461],r:0.0086},tkayden:{h:1,x:[1,0,0],a:[0.0881,0.838,0.0389],b:[0.0909,0.839,-0.0425],r:0.0086},tlee:{h:0.981,x:[0,0,1],a:[-0.0719,0.7857,0.0941],b:[0.0178,0.7857,0.1197],r:0.0084},tmaree:{h:1,x:[1,0,0],a:[0.0975,0.8534,0.0452],b:[0.0982,0.8552,-0.0443],r:0.0086},tmatt:{h:0.979,x:[0,0,1],a:[-0.0469,0.8107,0.0979],b:[0.0399,0.8107,0.0961],r:0.0084},tpete:{h:0.998,x:[1,0,0],a:[0.0977,0.8527,0.0424],b:[0.0977,0.8527,-0.0424],r:0.0086},tpita:{h:1,x:[1,0,0],a:[0.0979,0.8625,0.048],b:[0.0975,0.8643,-0.048],r:0.0086},tpriya:{h:0.979,x:[0,0,1],a:[-0.0425,0.8346,0.1082],b:[0.0416,0.8355,0.1082],r:0.0084},trangi:{h:1,x:[1,0,0],a:[0.1138,0.8552,0.038],b:[0.1143,0.8561,-0.048],r:0.0086},tscott:{h:1,x:[1,0,0],a:[0.0952,0.857,0.047],b:[0.0955,0.857,-0.048],r:0.0086},tshazza:{h:0.998,x:[0,0,1],a:[-0.0515,0.8211,0.0953],b:[0.047,0.8229,0.0974],r:0.0086},ttama:{h:0.998,x:[0,0,1],a:[-0.0497,0.8292,0.11],b:[0.0479,0.8283,0.1105],r:0.0086},ttane:{h:0.9791,x:[0,0,1],a:[-0.0443,0.8223,0.0992],b:[0.0434,0.8223,0.0989],r:0.0084}};
  /* per vertex, once per geometry: head weight, curvature (0 flat .. 1 a 2 cm bump, for the skin's scatter width) and cavity (creases, nostrils, collar folds). Welded by position so UV seams don't show. */
  function headAttr(o) { let br = null; const g = o.geometry; if (HDONE.has(g)) return; HDONE.add(g); const P = g.attributes.position, Nn = g.attributes.normal, n = P.count, a = new Float32Array(n * 3), si = g.attributes.skinIndex, sw = g.attributes.skinWeight, bs = o.skeleton && o.skeleton.bones; if (!g.boundingBox) g.computeBoundingBox();
    if (si && sw && bs) { const H = bs.map(b => /Head/i.test(b.name) ? 1 : 0), Q = bs.map(b => /Head|Neck|ForeArm|Hand/i.test(b.name) ? 1 : /Arm$/i.test(b.name) ? .55 : 0); br = new Float32Array(n); for (let i = 0; i < n; i++) br[i] = Q[si.getX(i)] * sw.getX(i) + Q[si.getY(i)] * sw.getY(i) + Q[si.getZ(i)] * sw.getZ(i) + Q[si.getW(i)] * sw.getW(i); for (let i = 0; i < n; i++) a[i * 3] = H[si.getX(i)] * sw.getX(i) + H[si.getY(i)] * sw.getY(i) + H[si.getZ(i)] * sw.getZ(i) + H[si.getW(i)] * sw.getW(i); for (let i = 0; i < n; i++) { const t = sw.getX(i) + sw.getY(i) + sw.getZ(i) + sw.getW(i) || 1; a[i * 3] /= t; br[i] /= t; } }
    try { const Hh = g.boundingBox.max.y || 1, S = 1.78 / Hh, W = new Int32Array(n), M = new Map(), q = 4e3 / Hh; let m = 0; for (let i = 0; i < n; i++) { const k = (Math.round(P.getX(i) * q) + 8192) * 268435456 + (Math.round(P.getY(i) * q) + 8192) * 16384 + Math.round(P.getZ(i) * q) + 8192; let w = M.get(k); if (w === undefined) M.set(k, w = m++); W[i] = w; }
      const p = new Float32Array(m * 3), nn = new Float32Array(m * 3), c = new Float32Array(m), t = new Float32Array(m), c2 = new Float32Array(m); for (let i = 0; i < n; i++) { const w = W[i] * 3; p[w] = P.getX(i) * S; p[w + 1] = P.getY(i) * S; p[w + 2] = P.getZ(i) * S; nn[w] += Nn.getX(i); nn[w + 1] += Nn.getY(i); nn[w + 2] += Nn.getZ(i); }
      for (let w = 0; w < m; w++) { const l = Math.hypot(nn[w * 3], nn[w * 3 + 1], nn[w * 3 + 2]) || 1; nn[w * 3] /= l; nn[w * 3 + 1] /= l; nn[w * 3 + 2] /= l; }
      const ix = g.index.array, E = []; for (let i = 0; i < ix.length; i += 3) for (let j = 0; j < 3; j++) { const u = W[ix[i + j]], v = W[ix[i + (j + 1) % 3]]; if (u !== v) E.push(u, v); }
      for (let e = 0; e < E.length; e += 2) { const u = E[e] * 3, v = E[e + 1] * 3, dx = p[v] - p[u], dy = p[v + 1] - p[u + 1], dz = p[v + 2] - p[u + 2], l2 = dx * dx + dy * dy + dz * dz + 1e-7, k = ((nn[v] - nn[u]) * dx + (nn[v + 1] - nn[u + 1]) * dy + (nn[v + 2] - nn[u + 2]) * dz) / l2; c[E[e]] += k; t[E[e]]++; c[E[e + 1]] += k; t[E[e + 1]]++; }
      for (let w = 0; w < m; w++) c[w] /= t[w] || 1; const cv = Float32Array.from(c); for (let r = 0; r < 3; r++) { c2.set(cv); t.fill(1); for (let e = 0; e < E.length; e += 2) { const u = E[e], v = E[e + 1]; c2[u] += cv[v]; t[u]++; c2[v] += cv[u]; t[v]++; } for (let w = 0; w < m; w++) cv[w] = c2[w] / t[w]; if (r === 0) c.set(cv); }
      for (let i = 0; i < n; i++) { const w = W[i]; a[i * 3 + 1] = Math.max(0, Math.min(1, Math.abs(cv[w]) / 45)); a[i * 3 + 2] = Math.max(0, Math.min(1, (-c[w] - 14) / 70)); } } catch (e) { err('curv', e); }
    g.setAttribute('aHd', new T.BufferAttribute(a, 3)); g.setAttribute('aBr', new T.BufferAttribute(br || new Float32Array(n).fill(1), 1));   /* bare: 1 where skin may show (head, neck, forearms, hands), 0 under the shirt and trousers */ }
  function mat(m, o, ck, H) { const k = /^hayden_skin/.test(m.name) ? 1 : /^hayden_hair/.test(m.name) ? 2 : /^hayden_cloth/.test(m.name) ? 3 : 0, rm = RMAPS.get(m.map), E = EYES[ck];
    const u = Object.assign({}, U, { uMap: { value: m.map }, uNrm: { value: m.normalMap || flatN }, uRgh: { value: rm || mid }, uHasRM: { value: rm ? 1 : 0 }, uMsk: { value: m.emissiveMap || mid }, uHasM: { value: m.emissiveMap && rm ? 1 : 0 }, uJaw: { value: E ? (Math.min(E.a[1], E.b[1]) - .045 * H) * 1.78 / H : 0 }, uCol: { value: v3(m.color.r, m.color.g, m.color.b) }, uKind: { value: k }, uNS: { value: m.normalMap ? 1.1 : 0 }, uBS: { value: 1.78 / H },
      uEyeA: { value: new T.Vector4(0, 0, 0, 0) }, uEyeB: { value: new T.Vector4(0, 0, 0, 0) }, uEyeX: { value: v3(0, 0, 1) } });
    if (E && k < 2 && Math.abs(H - E.h) < .003) { const q = 1.78 / H; u.uEyeA.value.set(E.a[0] * q, E.a[1] * q, E.a[2] * q, E.r * q); u.uEyeB.value.set(E.b[0] * q, E.b[1] * q, E.b[2] * q, E.r * q); u.uEyeX.value.fromArray(E.x); }
    const s = new T.ShaderMaterial({ vertexShader: VS, fragmentShader: FS, uniforms: u, skinning: true, side: m.side, fog: false, toneMapped: false }); s.name = 'lk ' + (m.name || 'figure'); s.map = m.map; s.color = m.color.clone(); s.userData.lk = 1; return s; }
  const flatN = new T.DataTexture(new Uint8Array([128, 128, 255, 255]), 1, 1, T.RGBAFormat); flatN.needsUpdate = true;
  function fig(f) { /* once per figure, straight after it is cloned (before darts and spares are hung on it) */ if (!f || !f.userData || f.userData.lk) return !!(f && f.userData && f.userData.lk);
    const M = []; let H = 0; f.traverse(o => { if (o.isSkinnedMesh && o.material && !Array.isArray(o.material) && o.material.map && o.geometry.attributes.uv) { headAttr(o); H = Math.max(H, o.geometry.boundingBox.max.y); M.push(o); } });
    f.userData.lk = M.length ? 1 : 0; if (!M.length) return false; const ck = f.userData.ck || (/(?:^|_)?([a-z]+)_Hips/.exec((M[0].skeleton.bones.find(b => /Hips$/.test(b.name)) || {}).name || '') || [])[1];
    M.forEach(o => { try { o.material = mat(o.material, o, ck, H); o.layers.enable(6); o.castShadow = false; } catch (e) { err('mat', e); } }); f.userData.lkM = M; f._trMats = []; f._trLit = null; return true; }

  /* ---------- rooms ---------- */
  const VEN = {}; let cur = null, curT = -1;
  /* addressed by content hash (build.js TOPS_LV), so a room is kept until it is repainted; an optional layer the build does not have is not asked for */
  const ver = p => (window.TOPS_LV || {})[p], imgOf = p => (window.TOPS_LV && !ver(p) ? Promise.reject(new Error('not in this build ' + p)) : window.TOPS_S3IMG(p)).then(u => new Promise((ok, no) => { const im = new Image(); im.onload = () => ok(im); im.onerror = () => no(new Error('decode ' + p)); im.src = u; }));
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
  const hexL = h => { const c = new T.Color(h); return [c.r, c.g, c.b]; }, colOf = c => typeof c === 'string' ? hexL(c) : Array.isArray(c) ? c.map(Number) : null;   /* Color.set is linear here (game4 colour management) */
  const dirOk = a => Array.isArray(a) && a.length === 3 && a.every(Number.isFinite) && Math.hypot(...a) > .01, lt = (a, b) => ({ dir: a && dirOk(a.dir) ? a.dir : b.dir, color: (a && colOf(a.color)) || b.color, intensity: a && Number.isFinite(a.intensity) ? a.intensity : b.intensity });
  /* the build lists every picture under s4/look: a room that has not landed is never asked for */
  const has = n => !window.TOPS_LOOK_FILES || TOPS_LOOK_FILES.indexOf('venues/' + n + '.webp') >= 0;
  function load(t) { t = clampT(t); if (VEN[t]) return VEN[t]; const k = KEYS[t], v = VEN[t] = mkVen(DEF[t]); v.n = 0; v.done = false; const got = [];
    const lay = (n, r) => Promise.all(['a', 'b', 'd', 'f'].filter(x => has(k + '_' + n + '_' + x)).map(x => imgOf(DIR + k + '_' + n + '_' + x + '.webp').then(im => { (v.lay[n] || (v.lay[n] = {}))[x] = tex(im); }).catch(() => {})));   /* the living layers come after the base, in their own time */
    v.lay = {}; const pic = (n, f) => (has(k + '_' + n) ? imgOf(DIR + k + '_' + n + '.webp') : Promise.reject(0)).then(im => { f(im); v.n++; }).catch(e => { got.push(n); });
    v.p = Promise.all([(has(k + '_oche') ? 0 : pic('pane', im => { v.tex.pane = tex(im); })), pic('oche', im => { v.tex.oche = tex(im); }), pic('walk', im => { v.tex.walk = tex(im); }), pic('env', im => { v.env = tex(im, true); v.sh = shOf(im); v.envOwn = true; }),
      fetch(DIR + k + '.json?v=' + (ver(DIR + k + '.json') || window.TOPS_BUILD || 'dev')).then(r => r.ok ? r.json() : null).then(j => { if (!j) return; const D = DEF[t]; v.lut = null; v.D = Object.assign({}, D, j, { key: lt(j.key, D.key), rim: lt(j.rim, D.rim), fill: lt(j.fill, D.fill), shadow: { color: (j.shadow && colOf(j.shadow.color)) || D.shadow.color, opacity: j.shadow && j.shadow.opacity != null ? j.shadow.opacity : D.shadow.opacity } }); if (j.haze && typeof j.haze === 'object') { v.D.haze = +j.haze.amount || 0; v.D.hazeC = colOf(j.haze.color); } v.own = true; }).catch(() => {})]).then(() => { v.done = true; if (cur === v) use(v); if (v.n) setTimeout(() => lay('oche').then(() => lay('walk')).then(() => v.tex.pane ? 0 : pic('pane', im => { v.tex.pane = tex(im); })).then(() => lay('pane')), 400);   /* the face-on room comes last: nothing needs it before the first big score */ return v; });
    return v; }
  /* the venue's look as a 16 cubed LUT, on display values: a neutral floor, contrast about middle grey, saturation, a cool-shadow / warm-light split */
  function lutOf(G) { G = Object.assign({ black: .012, con: 1.06, sat: 1.05, sh: [-.004, .000, .006], hi: [.008, .002, -.008] }, G || {}); const n = 16, d = new Uint8Array(n * n * n * 4); let o = 0; for (let b = 0; b < n; b++) for (let g = 0; g < n; g++) for (let r = 0; r < n; r++) { const c = [r / 15, g / 15, b / 15], l = .2126 * c[0] + .7152 * c[1] + .0722 * c[2]; for (let i = 0; i < 3; i++) { let v = l + (c[i] - l) * G.sat; v = v < .5 ? .5 * Math.pow(Math.max(0, v) * 2, G.con) : 1 - .5 * Math.pow(Math.max(0, 1 - v) * 2, G.con); v += G.sh[i] * (1 - l) * (1 - l) + G.hi[i] * l; v = G.black + (1 - G.black) * v; d[o++] = Math.max(0, Math.min(255, Math.round(v * 255))); } d[o++] = 255; }
    const t = new T.DataTexture3D(d, n, n, n); t.format = T.RGBAFormat; t.type = T.UnsignedByteType; t.minFilter = t.magFilter = T.LinearFilter; t.unpackAlignment = 1; t.needsUpdate = true; return t; }
  const RIM0 = v3(0, 0, 0); /* a camera half adapts to a warm room: pull a light's colour toward white, keep its brightness */
  function wb(c, k) { /* key and fill: a camera set about half way to neutral, so lit skin keeps one hue from the pub to the Palace */ const l0 = .2126 * c.x + .7152 * c.y + .0722 * c.z || 1; c.set(Math.pow(c.x, k), Math.pow(c.y, k), Math.pow(c.z, k)); return c.multiplyScalar(l0 / (.2126 * c.x + .7152 * c.y + .0722 * c.z || 1)); }
  const KEYY = 1.02; let studio = null;
  let LUTU = null, used = null; function use(v) { if (!v) return; const D = v.D, E = U; for (let i = 0; i < 9; i++) { const q = E.uSH.value[i].copy(v.sh[i]), l = .2126 * q.x + .7152 * q.y + .0722 * q.z; q.set(q.x + (l - q.x) * .62, q.y + (l - q.y) * .62, q.z + (l - q.z) * .62); } E.uEnv.value = v.env; E.uEnvG.value = D.envGain == null ? 1 : D.envGain;
    const L = (d, c, l) => { d.value.set(l.dir[0], l.dir[1], l.dir[2]).normalize(); wb(c.value.set(l.color[0], l.color[1], l.color[2]), d === E.uKeyD ? .24 : d === E.uFilD ? .2 : .9).multiplyScalar(l.intensity * (d === E.uKeyD ? .40 : d === E.uFilD ? .6 : 1.25)); }; L(E.uKeyD, E.uKeyC, D.key); { const q = E.uKeyD.value; if (q.y < .62) { const m = Math.hypot(q.x, q.z) || 1, k = Math.sqrt(1 - .62 * .62) / m; q.set(q.x * k, .62, q.z * k); } }   /* high enough that the chin always shades the neck */ L(E.uRimD, E.uRimC, D.rim); L(E.uFilD, E.uFilC, D.fill); if (D.rim2 && D.rim2.dir) L(E.uRm2D, E.uRm2C, lt(D.rim2, D.rim)); else E.uRm2C.value.set(0, 0, 0);
    { /* every room's key lands at the same strength on the player, give or take a tenth: the room sets its colour and mood, not whether you can see his face */ const c = E.uKeyC.value, y = .2126 * c.x + .7152 * c.y + .0722 * c.z || 1, w = v === studio ? 1 : KEYY * Math.max(.94, Math.min(1.06, .5 + .5 * y / KEYY)) / y; c.multiplyScalar(w); }
    { /* one key, a fill at about a third of it, an edge at about two thirds, whatever the room file says */ const Y = c => .2126 * c.x + .7152 * c.y + .0722 * c.z, k = Y(E.uKeyC.value), cap = (c, m) => { const y = Y(c.value); if (y > m * k) c.value.multiplyScalar(m * k / y); }; cap(E.uFilC, .30); cap(E.uRimC, 1.9); cap(E.uRm2C, 1.0); }
    E.uExp.value = typeof D.exposure === 'number' && v.own ? 1 : D.exposure || 1;
    if (D.white > .05) { /* the room team's white polo: this shirt under these lights has to land on the same value */ const n = v3(E.uKeyD.value.x * .35, .1, 1).normalize(), S = E.uSH.value, e = Math.max(0, .886227 * S[0].y + 2 * .511664 * (S[1].y * n.y + S[2].y * n.z + S[3].y * n.x)) * E.uEnvG.value / Math.PI * .8, V = .8 * (e + E.uKeyC.value.y * Math.max(0, n.dot(E.uKeyD.value)) + E.uFilC.value.y * .55), w = Math.pow(D.white, 2.2); E.uExp.value = Math.max(.95, Math.min(1.06, w / Math.max(.05, V)));   /* a nudge only: a lit cheek has to read the same in every room */ } const hz = Math.max(0, Math.min(.35, D.haze || 0)), m = v.sh[0]; { const h = D.hazeC; h ? E.uHaze.value.set(h[0], h[1], h[2], hz * .22) : E.uHaze.value.set(m.x * .3, m.y * .3, m.z * .3, hz * .35); } { /* an edge light picks up the room it crosses: a third of its colour comes from the room's own light */ const q = E.uSH.value[0], l = q.y > 0 ? 1 / (.2126 * q.x + .7152 * q.y + .0722 * q.z) : 0; [E.uRimC, E.uRm2C].forEach(c => { const y = .2126 * c.value.x + .7152 * c.value.y + .0722 * c.value.z; if (l) c.value.set(c.value.x * .78 + y * q.x * l * .22, c.value.y * .78 + y * q.y * l * .22, c.value.z * .78 + y * q.z * l * .22); }); } RIM0.copy(E.uRimC.value); KEY0.copy(E.uKeyC.value); if (LUTU) LUTU.value = v.lut || (v.lut = lutOf(D.grade)); used = v; }

  /* the plate: base plus its two light layers in linear light (each venue's own tone curve undone and redone), a depth-led shift, a breath in the lamps */
  const QV = 'varying vec2 vQ; void main(){vQ=uv; gl_Position=vec4(position.xy*2.,0.,1.);}';
  const PU = { uT: { value: white }, uLa: { value: black }, uLb: { value: black }, uDp: { value: white }, uA: { value: new T.Vector4(1, 1, .5, .5) }, uK: { value: new T.Vector4(0, 0, 0, 0) }, uP: { value: new T.Vector4(0, 0, 0, 0) }, uB: { value: 0 }, uS: { value: new T.Vector2() }, uD: { value: 1 }, uTm: { value: 0 } };
  let PF_ = ''; const PF = `precision highp float; varying vec2 vQ; uniform sampler2D uT,uLa,uLb,uDp; uniform vec4 uA,uK,uP; /* uK: a, b, curve (0 sRGB, 1 exp, 2 film), base holds the layers; uP: shift xy, depth on */ uniform float uB,uD,uTm; uniform vec2 uS;
/* the soft room is read from a small copy of the picture: one read per pixel shows that copy's squares (blocky at the Palace and Trans-Tasman, 25 Dec). Reads half a small pixel apart round the point melt them; same softness, one plain read when the room is sharp */
vec3 s4(sampler2D t,vec2 u){ if(uB<.3) return texture2D(t,u,uB).rgb; vec2 h=uS*.5; return .25*(texture2D(t,u+h,uB).rgb+texture2D(t,u-h,uB).rgb+texture2D(t,u+vec2(h.x,-h.y),uB).rgb+texture2D(t,u+vec2(-h.x,h.y),uB).rgb);}
vec3 s9(sampler2D t,vec2 u){ if(uB<.3) return texture2D(t,u,uB).rgb; vec2 h=uS*.75; return .5*s4(t,u)+.125*(texture2D(t,u+vec2(h.x,0.),uB).rgb+texture2D(t,u-vec2(h.x,0.),uB).rgb+texture2D(t,u+vec2(0.,h.y),uB).rgb+texture2D(t,u-vec2(0.,h.y),uB).rgb);}
float ign(vec2 p){return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715))));}
float hh(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
const mat3 OI=mat3(.79386,.07867,.07166,.15617,.90548,.03067,.07167,.01641,.80629);
float tk(vec2 c){float h=hh(c); return .5+.5*sin(uTm*(.8+1.6*h)+h*40.);}
vec3 un(vec3 d,float lift){ if(uK.z<.5) return pow(d,vec3(2.2)); if(uK.z<1.5) return -log(max(1.-d*d,vec3(1./1024.)));
  vec3 L=vec3(.0275,.0275,.0314)*lift; vec3 y=clamp(OIN*((d-L)/(1.-L)),0.,.9985),s=pow(y,vec3(1./1.91895)); return pow(.1108*s/(1.-s),vec3(1./.89673));}
vec3 re(vec3 x){ x=max(x,vec3(0.)); if(uK.z<.5) return pow(x,vec3(1./2.2)); if(uK.z<1.5) return sqrt(1.-exp(-x));
  vec3 L=vec3(.0275,.0275,.0314),z=pow(x,vec3(.89673)); return L+(1.-L)*clamp(OUTM*pow(z/(z+.1108),vec3(1.91895)),0.,1.);}
void main(){vec2 q=vQ-.5,u=uA.zw+q*uA.xy; if(uP.z>.5){vec2 o=uP.xy; float d=texture2D(uDp,u).r; d=mix(d,texture2D(uDp,u+(d-.45)*o).r,.7); u+=(d-.45)*o;}
  vec3 c=s9(uT,u); float tw=0.;
  if(uK.x!=0.||uK.y!=0.){ vec3 a=max(un(s4(uLa,u),0.)-.0015,0.),b=max(un(s4(uLb,u),0.)-.0015,0.);   /* the floor of a small webp is noise: leave it out of a flash */
    float sw=1.+.18*sin(u.x*7.-uTm*.55)*sin(u.y*3.+uTm*.31); vec2 cu=u*vec2(74.,66.),ce=floor(cu),fu=cu-ce; fu=fu*fu*(3.-2.*fu); tw=.62+.76*mix(mix(tk(ce),tk(ce+vec2(1.,0.)),fu.x),mix(tk(ce+vec2(0.,1.)),tk(ce+1.),fu.x),fu.y);
    c=re(un(c,1.)+a*(uK.x*sw)+b*(uK.y*tw+(tw-1.)*.45*uK.w)); }
  gl_FragColor=vec4(c*uD+(ign(gl_FragCoord.xy)-.5)/255.,1.);}`;
  { /* the film curve's outset matrix and its inverse, column-major for GLSL */ const O = [[1.3308, -.2203, -.1106], [-.1037, 1.127, -.0233], [-.0987, -.1525, 1.2513]], m = new T.Matrix3().set(O[0][0], O[0][1], O[0][2], O[1][0], O[1][1], O[1][2], O[2][0], O[2][1], O[2][2]), f = q => 'mat3(' + q.elements.map(v => v.toFixed(6)).join(',') + ')'; PF_ = PF.replace(/const mat3 OI=.*\n/, '').replace('OUTM', f(m)).replace('OIN', f(m.clone().invert())); }
  const quad = new T.PlaneGeometry(1, 1); const mk = (m, ro) => { const q = new T.Mesh(quad, m); q.renderOrder = ro; q.frustumCulled = false; q.visible = false; CX.keep(quad); CX.keep(m); CX.scene.add(q); return q; };
  const back = mk(new T.ShaderMaterial({ vertexShader: QV, fragmentShader: PF_, uniforms: PU, depthTest: false, depthWrite: false, fog: false, toneMapped: false }), -1.1e4); back.name = 'lkBack';
  /* the card in front of the player (a pint, a chair back, heads of the crowd): moves a little more than the room */
  const CU = { uT: { value: white }, uA: { value: new T.Vector4(1, 1, .5, .5) } };
  const card = mk(new T.ShaderMaterial({ vertexShader: QV, uniforms: CU, fragmentShader: 'precision highp float; varying vec2 vQ; uniform sampler2D uT; uniform vec4 uA; void main(){vec4 c=texture2D(uT,uA.zw+(vQ-.5)*uA.xy); gl_FragColor=c;}', transparent: true, depthTest: false, depthWrite: false, fog: false, toneMapped: false }), 1.0e4); card.name = 'lkCard';
  /* dust in the light: one draw, moved entirely in the vertex shader */
  const MU = { uTm: PU.uTm, uC: { value: v3(1, 1, 1) }, uPx: { value: 1 }, uAs: { value: 1 } };
  const mg = new T.BufferGeometry(); { const n = 46, a = new Float32Array(n * 3), b = new Float32Array(n * 3); let sd = 7; const r = () => (sd = (sd * 16807) % 2147483647) / 2147483647; for (let i = 0; i < n; i++) { a[i * 3] = r(); a[i * 3 + 1] = r(); a[i * 3 + 2] = r(); b[i * 3] = r(); b[i * 3 + 1] = r(); b[i * 3 + 2] = i < 7 ? 1 : 0; } mg.setAttribute('position', new T.BufferAttribute(a, 3)); mg.setAttribute('aR', new T.BufferAttribute(b, 3)); }
  const dust = new T.Points(mg, new T.ShaderMaterial({ uniforms: MU, transparent: true, depthTest: false, depthWrite: false, fog: false, toneMapped: false, blending: T.AdditiveBlending, vertexShader: 'attribute vec3 aR; uniform float uTm,uPx; varying float vA; void main(){float s=.25+aR.x*.75; vec2 p=vec2(fract(position.x+uTm*.006*(aR.y-.35)+.012*sin(uTm*.3*s+aR.x*40.)),fract(position.y+uTm*.0045*(aR.x-.62)+.01*sin(uTm*.23+aR.y*50.))); vA=(.35+.65*sin(uTm*.6*s+position.z*30.)*sin(uTm*.41+aR.y*20.))*smoothstep(0.,.12,p.x)*smoothstep(1.,.88,p.x)*smoothstep(0.,.15,p.y)*smoothstep(1.,.85,p.y)*mix(.34,.10,aR.z); gl_PointSize=uPx*mix(1.3+2.2*position.z,7.+9.*position.z,aR.z); gl_Position=vec4(p*2.-1.,0.,1.);}',
    fragmentShader: 'precision highp float; varying float vA; uniform vec3 uC; void main(){float r=length(gl_PointCoord-.5)*2.; float a=max(0.,vA)*(1.-smoothstep(.35,1.,r)); gl_FragColor=vec4(uC*a,0.);}' })); dust.frustumCulled = false; dust.renderOrder = 1.02e4; dust.visible = false; dust.name = 'lkDust'; CX.scene.add(dust); CX.keep(mg); CX.keep(dust.material);
  /* the floor under the walk-on: the figure's real shadow from the key plus the soft dark under the shoes, in the venue's shadow colour */
  const FU = { uShK: U.uShK, uShT: U.uShT, uMK: U.uMK, uMT: U.uMT, uC: { value: new T.Vector4(0, 0, 0, .6) }, uF1: { value: new T.Vector4(0, 0, 0, 0) }, uF2: { value: new T.Vector4(0, 0, 0, 0) } };
  const _f1 = v3(0, 0, 0), _f2 = v3(0, 0, 0); function foot(u, f, n) { const B = f.userData.B, a = B && B[n + 'Foot'], b = B && B[n + 'ToeBase']; if (!a || !b) { u.value.w = 0; return; } _f1.setFromMatrixPosition(a.matrixWorld); _f2.setFromMatrixPosition(b.matrixWorld); u.value.set((_f1.x + _f2.x) / 2 - f.position.x, (_f1.z + _f2.z) / 2 - f.position.z, Math.atan2(_f2.x - _f1.x, _f2.z - _f1.z), Math.max(0, 1 - Math.max(0, _f2.y - .05) / .12)); }
  const flo = new T.Mesh(new T.PlaneGeometry(3, 3).rotateX(-Math.PI / 2), new T.ShaderMaterial({ uniforms: FU, transparent: true, depthWrite: false, fog: false, toneMapped: false, vertexShader: 'varying vec4 vK,vT; varying vec2 vF; uniform mat4 uMK,uMT; void main(){vec4 w=modelMatrix*vec4(position,1.); vK=uMK*w; vT=uMT*vec4(w.xyz+vec3(0.,.02,0.),1.); vF=position.xz; gl_Position=projectionMatrix*viewMatrix*w;}',
    fragmentShader: `precision highp float; varying vec4 vK,vT; varying vec2 vF; uniform sampler2D uShK,uShT; uniform vec4 uC,uF1,uF2; float ft(vec4 f){vec2 d=vF-f.xy,x=vec2(sin(f.z),cos(f.z)); vec2 e=vec2(dot(d,vec2(x.y,-x.x))/.075,dot(d,x)/.155); return exp(-dot(e,e)*1.05)*f.w;} float ign(vec2 p){return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715))));}
float dep(sampler2D s,vec2 u){return dot(texture2D(s,u),vec4(.9961089/16777216.,.9961089/65536.,.9961089/256.,.9961089));}
float occ(sampler2D s,vec3 c,float r,float a){if(c.x<.01||c.x>.99||c.y<.01||c.y>.99)return 0.;float k=0.;for(int i=0;i<16;i++){float f=float(i)+.5,q=sqrt(f/16.)*r,t=f*2.3999632+a;k+=step(dep(s,c.xy+vec2(cos(t),sin(t))*q),c.z-.004);}return k/16.;}
void main(){float a=ign(gl_FragCoord.xy)*.8; float k=occ(uShK,vK.xyz,.04,a)*.55, t=occ(uShT,vT.xyz,.11,a)*.5, c=max(ft(uF1),ft(uF2))*.90; float f=1.-smoothstep(.35,1.35,length(vF)); gl_FragColor=vec4(uC.rgb,(1.-(1.-k)*(1.-t)*(1.-c))*uC.a*f);}` })); flo.renderOrder = -9e3; flo.frustumCulled = false; flo.visible = false; flo.name = 'lkFloor'; CX.scene.add(flo); CX.keep(flo.geometry); CX.keep(flo.material);

  const _sz = new T.Vector2(), _vp = new T.Vector4();
  /* the room follows the camera's own push-in at half strength, as something far behind him would */
  let W0 = 0; function plateZ(c) { const S = window.TOPS_SHOT, L = S && S.last; if (!L) return 1; const h = 2 * L.dist * Math.tan(c.fov * Math.PI / 360); if (!W0 || lastFig !== wF) { W0 = h; wF = lastFig; } return Math.max(1, Math.min(1.3, 1 + (W0 / h - 1) * .5)); } let wF = null;
  function plate(t, asp, hid, zoom, ax, ay, blur, dim) { const im = t.image, pa = im.width / im.height, va = asp / (1 - hid), sx = pa > va ? va / pa : 1, sy = pa > va ? 1 : pa / va, z = 1.05 * zoom, now = RM ? 0 : performance.now() / 1000;
    const dx = Math.sin(now * .21) * .010 + Math.sin(now * .083) * .008, dy = Math.sin(now * .17 + 1.3) * .006, mx = Math.max(0, .5 - sx / z / 2), my = Math.max(0, .5 - sy / z / 2), kx = Math.max(-mx, Math.min(mx, (ax - .5) + dx)), ky = Math.max(-my, Math.min(my, (ay - .5) + dy));
    /* the part of the viewport above the dock gets the whole plate; what is under the dock just continues it */
    const Ax = sx / z, Ay = sy / z / (1 - hid), cy = .5 + ky - hid * .5 * Ay; PU.uT.value = t; PU.uA.value.set(Ax, Ay, .5 + kx, cy); PU.uB.value = blur; { const k = Math.pow(2, blur); PU.uS.value.set(Ax / Math.max(1, _vp.z) * k, Ay / Math.max(1, _vp.w) * k); } PU.uD.value = dim; PU.uTm.value = now % 1000; U.uBg.value = t; U.uBgA.value.copy(PU.uA.value);
    const L = lay_ || NOL, G = cur.D.groups || NOL, cu = cur.D.curve, full = G.rest !== 'base', pa_ = puls(0), pb_ = puls(1), br = .05 * Math.sin(now * 1.1) + .035 * Math.sin(now * 2.7 + 1), ia = G.a && G.a.idle != null ? G.a.idle : full ? 1 : 1, off = full ? 1 : 0;
    PU.uLa.value = L.a || black; PU.uLb.value = L.b || black; PU.uK.value.set(L.a ? ia * (1 + br) + pa_ - off : 0, L.b ? (G.b && G.b.idle != null && full ? G.b.idle : 1) * (1 + br * .6) + pb_ - off : 0, cu ? (cu.type === 'exp' ? 1 : cu.type === 'film' ? 2 : 0) : 0, off); if (!L.a && !L.b) PU.uK.value.set(0, 0, 0, 0);
    PU.uDp.value = L.d || white; PU.uP.value.set((Math.sin(now * .23) * .0075 + aimX * .006) * Math.min(1, 1.2 / z), Math.sin(now * .19 + 2) * .004, L.d && fxP ? 1 : 0, 0);
    if (L.f) { CU.uT.value = L.f; CU.uA.value.set(Ax * .97, Ay * .97, .5 + kx - Math.sin(now * .23) * .012 - aimX * .012, cy + .006 * Math.sin(now * .19)); card.visible = true; } }
  let keyS = -1, keyA = null, keyF = null, keyZ = 0; const KEY0 = v3(1, 1, 1), _q1 = new T.Quaternion();
  /* where the face points, in the world. At the oche both players look at the board (-z), whatever the body does; anywhere else the figure's own forward */
  function faceDir(f, o, oche) { o.set(0, 0, -1); if (!oche) o.applyQuaternion(f.getWorldQuaternion(_q1)); return o; }
  /* the key stands on the side the face is turned to, 37 degrees up: 43 degrees round from the lens for a face-on portrait (shape from one side), 32 for the side-on throw camera, so the cheek
     we look at is the brightest skin in the picture and the nose and brow still model. az: the face, 0 = into the lens, + = right */
  function aimKey(az, now) { const D = used && used.D.key.dir || [-1, 1, 1], home = D[0] > 0 ? 1 : -1; let sd = az < -.3 ? -1 : az > .3 ? 1 : home; keyS = sd; const t = sd * (.75 - .19 * Math.min(1, Math.abs(az) / 1.4)); keyA = keyA == null || now || lastFig !== keyF || Math.abs(az - keyZ) > .3 ? t : keyA + (t - keyA) * .1; keyF = lastFig; keyZ = az;   /* a cut moves the light with the camera; anything slower glides */
    U.uKeyD.value.set(Math.sin(keyA) * .80, .60, Math.cos(keyA) * .80).normalize(); const rx = Math.abs(U.uRimD.value.x); U.uRimD.value.x = keyA > 0 ? -rx : rx; if (U.uRm2C.value.y > 0) U.uRm2D.value.x = keyA > 0 ? Math.abs(U.uRm2D.value.x) : -Math.abs(U.uRm2D.value.x); }
  const t0_ = v => v.tex.oche || v.tex.pane;
  let fadeF = null, fadeT = 0;
  let hidB = false, bvis = true, svis = true, b5 = null, b5v = true; const NOL = {}, PUL = [{ t0: -1e9, a: 0, d: 1 }, { t0: -1e9, a: 0, d: 1 }]; let lay_ = null, aimX = 0;
  function puls(i) { const p = PUL[i], t = performance.now() - p.t0; if (t < 0 || t > p.d) return 0; const k = t < 70 ? t / 70 : 1 - (t - 70) / (p.d - 70); return p.a * k * k * (RM ? .35 : 1); }
  window.TOPS_ROOM = { pulse(g, a, ms) { const G = (cur && cur.D.groups) || {}, n = performance.now(), hit = i => { PUL[i].t0 = n; PUL[i].a = Math.max(0, Math.min(3, a == null ? 1 : +a || 0)); PUL[i].d = Math.max(200, Math.min(6000, ms || 900)); }; if (g === 'all' || g == null) { hit(0); hit(1); } else if (g === 'a' || (G.a && G.a.name === g)) hit(0); else hit(1); }, state: () => ({ tier: curT, a: puls(0), b: puls(1), layers: cur && Object.keys(cur.lay || {}).map(k => k + ':' + Object.keys(cur.lay[k]).join('')) }) };
  /* the board's direction as this camera sees it: 0 = straight into the lens, +-1.57 = across the picture */
  function lineAz(c) { _f2.set(0, 0, -1).transformDirection(c.matrixWorldInverse); return Math.atan2(_f2.x, _f2.z); }
  function pre(c) { c.updateMatrixWorld(true);   /* the camera has just been placed: everything below reads where it is now, not last frame */ const st = CX.S(), tr = clampT(CX.tier()); if (tr !== curT || !cur) { const o = cur; curT = tr; cur = load(tr); if (o && o !== cur) { for (const k in o.tex) o.tex[k].dispose(); for (const k in o.lay) for (const x in o.lay[k]) o.lay[k][x].dispose(); }/* one room on the GPU at a time */ } if (used !== cur) use(cur);
    const sb = CX.back(), v = cur, face = c === CX.faceCam, brd = c === CX.boardCam; back.visible = card.visible = dust.visible = flo.visible = false; lay_ = null; fin = 0; const old = !!(sb && CX.oldHas()); if (sb) sb.visible = old;
    CX.blobs().forEach(HIDE);
    if (face && CX.board) { bvis = CX.board.visible; svis = CX.surround.visible; CX.board.visible = CX.surround.visible = false; hidB = true; if (!b5) b5 = CX.scene.children.find(q => q.children.some(m => m.name === 'board5 face')) || null; if (b5) { b5v = b5.visible; b5.visible = false; } }   /* side on, the real board would stand edge-on in the picture */
    if (brd) { const t = v.tex.oche || v.tex.pane; if (t && window.TOPS_BOARD5 && TOPS_BOARD5.fills && TOPS_BOARD5.fills(c)) { if (sb) sb.visible = false; } else if (t) { plate(t, c.aspect, 0, 1, .5, .6, 4, .42); back.visible = true; if (sb) sb.visible = false; } return; }
    let f = null; const op = CX.opp(), fp = CX.fp(), me = CX.me(); if (face) f = op && op.visible && !op.userData.waiting ? op : fp && fp.visible ? fp : op && op.visible ? op : null; else f = me && me.visible ? me : op && op.visible ? op : null;
    R.getCurrentViewport(_vp); const H = face ? CX.hid() : 0;
    if (face && v.wU) { v.wU = false; if (v.tex.walk && t0_(v)) v.tex.walk.dispose(); }   /* the walk-on picture leaves the GPU once the match is on */
    /* which room: the camera's own angle to the throw line decides, so a cut and its room always change on the same frame. Side on (over 62 degrees round from the board): the oche view, board to
       the left. Face on (reaction close-up, any other cut): the pane view. No pane picture yet: the oche view, thrown well out of focus. */
    const so = !face || Math.abs(lineAz(c)) > 1.08, X = v.tex, t = (face ? (so ? X.oche || X.pane : X.pane || X.oche) || X.walk : X.walk || X.oche) || (old ? null : v.env);   /* until the picture lands: the room's own light, soft, never a black box */
    if (t) { const oc = t === X.oche; if (t === X.walk) v.wU = true; lay_ = v.lay && v.lay[oc ? 'oche' : t === X.walk ? 'walk' : 'pane'];
      const px = Math.log2(t.image.width / Math.max(1, _vp.z)), bl = !face ? 0 : t === X.pane ? Math.max(0, px) : so ? Math.max(.35, Math.min(2.4, px + 1.5)) : Math.max(2.8, px + 3.6);
      plate(t, c.aspect, H, face && so ? plateZ(c) : face && oc ? 1.35 : 1, .5, face && oc ? .61 : .5, bl, t === v.env ? .55 : face ? .90 : 1); back.visible = true; if (sb) sb.visible = false; U.uWrap.value = .75; } else U.uWrap.value = 0;
    U.uBgR.value.set(_vp.x, _vp.y, _vp.z, _vp.w); const walk = !face && !!window.TOPS_WALKFULL;
    { const k = 1 + (puls(0) + puls(1)) * .55; U.uRimC.value.copy(RIM0).multiplyScalar(k); }   /* when the room flashes, the player's edge flashes with it */
    if (st && st.aim) aimX += (Math.max(-1, Math.min(1, st.aim.x / 170)) - aimX) * .05;
    if (face || walk) { fin = face ? 1 : 2; FU2.uV.value.set(face ? .55 : .42, face ? .22 : .30, H, face ? .04 : .12); dust.visible = !RM && fxD; MU.uC.value.copy(U.uKeyC.value).multiplyScalar(.30); MU.uPx.value = R.getPixelRatio(); }
    if (f !== fadeF) { fadeF = f; fadeT = performance.now(); if (f && f.userData._seen) fadeT = -1e9; if (f) f.userData._seen = 1; } U.uFade.value = 1;   /* players change on a straight cut: the dotted dissolve looked like a fault (critic, 25 Dec) */
    if (f && f.userData.lk) { faceDir(f, _f2, face); _f2.transformDirection(c.matrixWorldInverse); aimKey(Math.atan2(_f2.x, _f2.z), false); if (!face) U.uKeyC.value.set(1.20, 1.10, .985);   /* the follow spot: on every walk-on the same clean 5000 K beam, so a lit cheek lands near (205,165,140) whatever the room does */
      shadows(f, c, false); if (!face && f === me) { flo.visible = true; flo.position.set(f.position.x, .004, f.position.z); foot(FU.uF1, f, 'Left'); foot(FU.uF2, f, 'Right'); const s = v.D.shadow; FU.uC.value.set(s.color[0] * .3, s.color[1] * .3, s.color[2] * .3, Math.min(.95, .35 + s.opacity * .95)); } } else U.uShOn.value = 0; }
  const HIDE = m => { m.visible = false; };
  /* ---------- the final pass ---------- */
  const FU2 = { uS: { value: white }, uBl: { value: white }, uL: { value: null }, uV: { value: new T.Vector4(.5, .5, 0, .2) }, uTm: PU.uTm, uK: { value: 0 }, uPx: { value: new T.Vector2(1, 1) } }; LUTU = FU2.uL;
  const oC = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1), fs = f => new T.Mesh(quad, f), shd = (u, f) => { const m = new T.ShaderMaterial({ vertexShader: QV, fragmentShader: f, uniforms: u, depthTest: false, depthWrite: false, fog: false, toneMapped: false }); CX.keep(m); const q = fs(m); q.frustumCulled = false; return q; };
  const BU = { uS: { value: white }, uPx: { value: new T.Vector2(1, 1) } };
  const qD = shd(BU, 'precision highp float; varying vec2 vQ; uniform sampler2D uS; uniform vec2 uPx; vec3 t(vec2 o){vec4 c=texture2D(uS,vQ+o*uPx); float m=max(c.r,max(c.g,c.b)); return c.rgb*c.rgb*smoothstep(.80,.97,m)*c.a;} void main(){gl_FragColor=vec4((t(vec2(-1.,-1.))+t(vec2(1.,-1.))+t(vec2(-1.,1.))+t(vec2(1.,1.)))*.25,1.);}');
  const GU = { uS: { value: white }, uPx: { value: new T.Vector2(1, 0) } };
  const qG = shd(GU, 'precision highp float; varying vec2 vQ; uniform sampler2D uS; uniform vec2 uPx; void main(){vec3 c=texture2D(uS,vQ).rgb*.1964; c+=(texture2D(uS,vQ+uPx*1.411).rgb+texture2D(uS,vQ-uPx*1.411).rgb)*.2969; c+=(texture2D(uS,vQ+uPx*3.294).rgb+texture2D(uS,vQ-uPx*3.294).rgb)*.0945; c+=(texture2D(uS,vQ+uPx*5.6).rgb+texture2D(uS,vQ-uPx*5.6).rgb)*.0104; gl_FragColor=vec4(c,1.);}');
  const qF = shd(FU2, `precision highp float; precision highp sampler3D; varying vec2 vQ; uniform sampler2D uS,uBl; uniform sampler3D uL; uniform vec4 uV; uniform float uTm,uK; uniform vec2 uPx;
float h2(vec2 p){vec3 a=fract(vec3(p.xyx)*.1031); a+=dot(a,a.yzx+33.33); return fract((a.x+a.y)*a.z);}
void main(){vec2 q=vQ-.5; float r2=dot(q,q); vec2 ca=q*smoothstep(.16,.5,r2)*uPx*2.6; vec4 m=texture2D(uS,vQ); vec3 c=vec3(texture2D(uS,vQ+ca).r,m.g,texture2D(uS,vQ-ca).b);
  if(uK>.001) c=sqrt(c*c+texture2D(uBl,vQ).rgb*uK);
  vec2 e=(vQ-vec2(.5,.56))*vec2(1.,.9); float a=smoothstep(.10,.62,dot(e,e)*2.)*uV.x,f=1.-smoothstep(uV.z,uV.z+uV.w,vQ.y); c*=(1.-a)*(1.-f*f*uV.y);
  c=texture(uL,clamp(c,0.,1.)*(15./16.)+.5/16.).rgb; float l=dot(c,vec3(.3,.6,.1)); float g=h2(gl_FragCoord.xy+vec2(floor(mod(uTm*24.,97.))*17.,3.))-.5; c+=g*(.020*(1.-l*.6)); gl_FragColor=vec4(c,1.);}`);
  let rtF = null, rB1 = null, rB2 = null, fin = 0, bloomOn = true, paneR = 9, ms = 4, lutOn = true; const _bs = new T.Vector2();
  function finRT(w, h) { if (!rtF) { rtF = new T.WebGLMultisampleRenderTarget(w, h, { minFilter: T.LinearFilter, magFilter: T.LinearFilter, depthBuffer: true, stencilBuffer: false, encoding: R.outputEncoding }); rtF.samples = ms; const o = { minFilter: T.LinearFilter, magFilter: T.LinearFilter, depthBuffer: false, stencilBuffer: false }; rB1 = new T.WebGLRenderTarget(w >> 2, h >> 2, o); rB2 = new T.WebGLRenderTarget(w >> 2, h >> 2, o); }
    if (rtF.width !== w || rtF.height !== h) { rtF.setSize(w, h); rB1.setSize(Math.max(1, w >> 2), Math.max(1, h >> 2)); rB2.setSize(Math.max(1, w >> 2), Math.max(1, h >> 2)); } }
  const pass = (q, rt) => { R.setRenderTarget(rt); raw(q, oC); };
  function finish(s, c) { const ps = Math.min(1, paneR / R.getPixelRatio()), w = Math.round(_vp.z * ps), h = Math.round(_vp.w * ps); finRT(w, h); U.uBgR.value.set(0, 0, w, h); U.uAl.value = 1; try { R.setRenderTarget(rtF); raw(s, c); if (window.TOPS_DEBUGHOOKS) snap(); } finally { U.uAl.value = 0; }
    if (bloomOn) { BU.uS.value = rtF.texture; BU.uPx.value.set(1 / w, 1 / h); pass(qD, rB1); GU.uS.value = rB1.texture; GU.uPx.value.set(2 / rB1.width, 0); pass(qG, rB2); GU.uS.value = rB2.texture; GU.uPx.value.set(0, 2 / rB1.height); pass(qG, rB1); }
    FU2.uS.value = rtF.texture; FU2.uBl.value = rB1.texture; FU2.uK.value = bloomOn ? .55 : 0; FU2.uPx.value.set(1 / w, 1 / h); R.setRenderTarget(null); raw(qF, oC); }
  const snap = () => { const i = R.info.render; STAT.last = { calls: i.calls, tris: i.triangles, dpr: R.getPixelRatio(), px: [Math.round(_vp.z), Math.round(_vp.w)], bloom: bloomOn, sh: rtK && rtK.width }; STAT.frames++; };
  R.render = function (s, c) { if (s !== CX.scene || inPre) return raw(s, c); inPre = true; let r; fin = 0; hidB = false; try { pre(c); } catch (e) { err('pre', e); fin = 0; } try { if (fin && lutOn && R.getRenderTarget() === null && _vp.z > 8 && _vp.w > 8) { try { finish(s, c); } catch (e) { err('final', e); R.setRenderTarget(null); r = raw(s, c); } } else r = raw(s, c); } finally { inPre = false; if (hidB) { CX.board.visible = bvis; CX.surround.visible = svis; if (b5) b5.visible = b5v; } } return r; };

  /* ---------- render scale and quality: 2.25 device px per CSS px asked for on a phone; look-perf's governor (tc/look/03quality.js) caps it and says when bloom, dust, parallax and shadow size go ---------- */
  const phone = innerWidth <= 700, Q = window.TOPS_QUALITY; let fxP = true, fxD = true;
  if (phone && !(window.TOPS_q20has && TOPS_q20has('dpr1'))) { R.setPixelRatio(Math.min(2.25, devicePixelRatio || 1)); CX.resize(); }
  function quality(l, fx) { bloomOn = fx.bloom !== false; fxD = fx.particles !== false; fxP = fx.parallax !== false; const n = fx.shadow >= 1 ? 1024 : 640; if (rtK && rtK.width !== n) { rtK.setSize(n, n); rtT.setSize(n / 2, n / 2); lastFig = null; } shN = n; shEvery = l >= 1 ? 2 : 1; paneR = fx.pane || 9; }
  if (Q && Q.on) Q.on(quality);

  /* ---------- portraits, hero, home still: a studio with the same shader; returns a canvas (transparent unless bg) ---------- */
  let shRT = null; const SHB = {};
  function shot(f, sc, cam, W, H, bg, ss) { const SS = ss || 2, w = W * SS, h = H * SS, keep = used; if (!studio) studio = mkVen(STUDIO); use(studio); const wr = U.uWrap.value, fd = U.uFade.value; U.uWrap.value = 0; U.uFade.value = 1;
    const rt = shRT = shRT || new T.WebGLMultisampleRenderTarget(w, h, { depthBuffer: true, stencilBuffer: false, encoding: T.sRGBEncoding }); if (rt.width !== w || rt.height !== h) rt.setSize(w, h); const rt0 = R.getRenderTarget(), ca = R.getClearAlpha(), cc = R.getClearColor(new T.Color()), b0 = sc.background, buf = SHB[w + 'x' + h] || (SHB[w + 'x' + h] = new Uint8Array(w * h * 4));
    try { cam.updateMatrixWorld(true); if (f.userData.lk) { f.updateMatrixWorld(true); faceDir(f, _f2, false).transformDirection(cam.matrixWorldInverse); aimKey(Math.atan2(_f2.x, _f2.z), true); shadows(f, cam, true); } else U.uShOn.value = 0; sc.background = null; R.setRenderTarget(rt); R.setClearColor(0, 0); R.clear(); raw(sc, cam); R.readRenderTargetPixels(rt, 0, 0, w, h, buf); }
    finally { sc.background = b0; R.setRenderTarget(rt0); R.setClearColor(cc, ca); U.uWrap.value = wr; U.uFade.value = fd; lastFig = null; keyA = null; if (keep) use(keep); }
    const c0 = document.createElement('canvas'); c0.width = w; c0.height = h; const x0 = c0.getContext('2d'), id = x0.createImageData(w, h); for (let y = 0; y < h; y++) id.data.set(buf.subarray((h - 1 - y) * w * 4, (h - y) * w * 4), y * w * 4); x0.putImageData(id, 0, 0);
    const c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d'); if (bg) { const g = x.createRadialGradient(W * .42, H * .38, W * .05, W * .5, H * .5, W * .75); g.addColorStop(0, '#3a3d44'); g.addColorStop(.55, '#1b1d22'); g.addColorStop(1, '#0b0c0e'); x.fillStyle = g; x.fillRect(0, 0, W, H); } x.imageSmoothingQuality = 'high'; x.drawImage(c0, 0, 0, W, H); return c; }

  window.TOPS_LIT = { on: true, fig, shot, quality, tune(o) { if ('pane' in o) paneR = o.pane; if ('every' in o) shEvery = o.every; if ('full' in o) U.uFull.value = o.full; if ('ms' in o && o.ms !== ms) { ms = o.ms; if (rtF) { rtF.dispose(); rtF = null; } } if ('bloom' in o) bloomOn = o.bloom; if ('final' in o) lutOn = o.final; }, use: v => use(v), load, U, DEF, STUDIO, stat: () => Object.assign({}, STAT, { err: window.TOPS_LIT_ERR || [], ven: cur && { n: cur.n, own: cur.own, env: !!cur.envOwn, done: cur.done }, tier: curT, room: TOPS_ROOM.state() }), has: t => { const v = VEN[clampT(t)]; return !!(v && (v.tex.walk || v.tex.pane || v.tex.oche)); }, ready: t => load(t).p };
  try { CX.figs().forEach(f => { if (f && f._trMats) fig(f); }); } catch (e) { err('figs', e); }
})();
