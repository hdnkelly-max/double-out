/* LOOK · the title stage (branch look-title): one living picture behind the loader's last frame, sign-in, the title and the first-night welcome.
   window.TOPS_STAGE.show(host, { scene:'palace'|'kauri', who:'hayden'|...|'group'|null, name:'HAYDEN', k, dim }) puts it at the back of `host`; .hide() takes it away and stops the clock.
   Two ways to draw the same frame, always lined up because every layer was rendered from one camera (blender/jobs/title_palace.py):
     1 plain pictures (background + figure): on at once, and all there is if WebGL2 is missing or reduced data is on;
     2 one WebGL2 pass on top: depth parallax, two beam groups, phones, the LED walkway with the player's own name, the figure's stage rims in time with the beams, dust, grain.
   Asleep whenever its screen is hidden or the tab is in the back; 30 frames a second; pixel ratio capped at 2 and stepped down if frames run long. Presentation only: reads nothing but what it is given. */
(function () {
  if (!window.TOPS_LOOK) return;
  const D = 's4/look/title/', DIST = 2.7, CAMZ = 1, CAMX = .36;
  /* frames in metres on the figure's plane: [width, top z, bottom z, centre x] (FR in title_palace.py) */
  const FR = { tall: [1.12, 2.24, -.19, .03], wide: [3.45, 2.06, 0, -.80], hero: [1.20, 1.95, -.05, -.06], group: [2.6, 1.98, -.05, .02] };
  const ASSET = p => { const h = (window.TOPS_S3V || {})[p]; return p + (h ? '?v=' + h : ''); };
  const still = () => { try { return matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { return false; } };
  const img = src => new Promise((ok, no) => { const i = new Image(); i.decoding = 'async'; i.onload = () => i.naturalWidth > 8 ? ok(i) : no(new Error(src)); i.onerror = () => no(new Error(src)); i.src = ASSET(D + src); });
  const WHO = ['hayden', 'tdavid', 'tlee', 'tgene', 'taroha', 'tmatt', 'tpriya', 'ttane', 'tgraham'];
  const FIG = WHO.concat('group');   /* figures that have been rendered (s4/look/title/hero_<who>.webp); anyone else gets the four mates, never somebody else's face */
  let el, bg, fig, cv, gl, P, Q, U = {}, UQ = {}, T = {}, o = null, raf = 0, last = 0, t0 = 0, geo = null, dpr = 1, slow = 0, gen = 0, ready = false, aim = [0, 0], par = [0, 0], lit = 0, dust = null, frames = 0;

  const VS = '#version 300 es\nin vec2 p;out vec2 v;void main(){v=p*.5+.5;gl_Position=vec4(p,0.,1.);}';
  const FS = `#version 300 es
precision highp float;in vec2 v;out vec4 o;
uniform sampler2D uB,uF,uH,uR,uN;uniform vec4 uFr,uHf,uV;uniform vec2 uP;uniform vec3 uK,uC;uniform float uW;uniform float uT,uL,uS,uHas,uFx,uA;
/* the shared tone curve: out = sqrt(1-exp(-x)) (critique/CONTRACT.md); the picture is opened to light, light is added, the curve goes back on */
vec3 op(vec3 c){c=min(c,vec3(.985));return -log(1.-c*c);}vec3 cl(vec3 x){return sqrt(1.-exp(-max(x,0.)));}
float h1(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),f.x),f.y);}
vec2 uvb(vec2 m){return vec2((m.x-(uFr.w-uFr.x*.5))/uFr.x,(uFr.y-m.y)/(uFr.y-uFr.z));}
float at(vec2 u,vec2 q){u=clamp(u,vec2(.004),vec2(.996));vec3 s=texture(uF,(u+q)*.5).rgb;return s.g;}
vec2 rot(vec2 m,vec2 c,float a){float s=sin(a),k=cos(a);m-=c;return c+vec2(k*m.x-s*m.y,s*m.x+k*m.y);}
void main(){
  vec2 m=vec2(mix(uV.x,uV.y,v.x),mix(uV.w,uV.z,v.y));                                  /* this pixel, in metres on the figure's plane */
  float d=uFx>.5?at(uvb(m),vec2(1,1)):.2;vec2 mb=m-uP*(d-.35);vec2 u=clamp(uvb(mb),vec2(.001),vec2(.999));
  vec3 c=op(texture(uB,u).rgb)*uK.z;
  if(uFx>.5){
    float a=at(uvb(rot(mb,vec2(.55,2.0),uW*.045*sin(uT*.31))),vec2(0)),b=at(uvb(rot(mb,vec2(.55,2.0),uW*.040*sin(uT*.27+2.1))),vec2(1,0)),p=at(u,vec2(0,1));
    a*=a;b*=b;p*=p;float drift=.72+.5*ns(mb*vec2(2.2,1.1)+vec2(uT*.05,-uT*.03));
    c+=uC*(a*uK.x+b*uK.y)*drift*mix(.55,1.5,uW);
    float tw=.25+1.1*smoothstep(.35,.8,ns(mb*vec2(9.,13.)+vec2(uT*.35,uT*.22)));c+=mix(vec3(1.,.55,.22),vec3(.92,.96,1.),uW)*p*mix(.25+.35*tw,tw*2.2,uW)*uL;
  }
  /* the LED walkway: where this pixel's ray meets the floor */
  if(mb.y<uS-.02&&uA>0.){float s=uS/(uS-mb.y);vec2 w=vec2(${CAMX}+(mb.x-${CAMX})*s,-${DIST}+${DIST}*s);
    if(abs(w.x)<1.0&&w.y<18.6){
      float far=smoothstep(17.,3.,w.y),foot=fwidth(w.x);vec2 q=w;float cell=.030,vis=smoothstep(.45,.12,foot/cell);
      vec2 g=fract(q/cell)-.5;float dot_=mix(1.,smoothstep(.52,.22,length(g))*1.9,vis);if(vis>0.)q=mix(q,(floor(q/cell)+.5)*cell,vis);
      vec2 tu=vec2(q.x/2.04+.5,fract((q.y+uT*.42)/4.2));vec4 n=textureLod(uN,vec2(tu.x,1.-tu.y),clamp(log2(max(fwidth(w.x)/2.04,length(vec2(dFdx(w.y),dFdy(w.y)))/8.4)*512.)+.4,0.,6.));
      float edge=smoothstep(1.,.93,abs(w.x)),run=.55+.45*smoothstep(.0,.5,fract((w.y+uT*2.6)/9.3));
      float sh=1.-.78*smoothstep(.62,.05,length((w-vec2(-.02,.05))/vec2(.8,.75)))*uHas;
      vec3 led=vec3(1.,.93,.80)*n.r*.95+vec3(.80,.012,.018)*(n.g*1.2+.16*run);
      c+=led*dot_*edge*sh*mix(.10,1.,far)*uA;
    }}
  /* the figure, one plane nearer: lit rims swell with the beams, a little of the room wraps round its edge */
  if(uHas>.5){vec2 mh=m-uP*(.81-.35);vec2 h=vec2((mh.x-uHf.x)/uHf.z,(uHf.y-mh.y)/uHf.w);
    if(h.x>0.&&h.x<1.&&h.y>0.&&h.y<1.){vec4 f=texture(uH,h);float al=f.a;if(al>.002){vec3 F=op(f.rgb/max(al,.001));
      vec3 r=texture(uR,vec2(h.x*.5,h.y)).rgb;float rl=r.g*r.g,rr=texture(uR,vec2(.5+h.x*.5,h.y)).g;rr*=rr;
      F+=vec3(.80,.90,1.)*rl*uK.x*.85+vec3(1.,.24,.10)*rr*uK.y*.85;
      float e=1.-textureLod(uH,h,4.5).a;vec3 bl=op(textureLod(uB,u,5.).rgb);F+=bl*e*.30;
      c=mix(c,F*mix(.55,1.,uK.z),al);}}}
  vec2 z=v-.5;c*=1.-.42*dot(z,z);vec3 r=cl(c);r+=(h1(v*917.+fract(uT))-.5)*.018;o=vec4(r*uL2(),1.);
}`.replace('uL2()', '1.');
  const VQ = `#version 300 es
in vec4 s;uniform vec4 uV;uniform vec2 uP;uniform float uT,uD;out float a;void main(){float y=s.y;/* depth from camera, metres */
  vec3 w=vec3(s.x+.22*sin(uT*.13+s.w*6.3)+uT*.02*(s.w-.5),0.,mod(s.z+uT*(.012+.03*s.w),3.4)-.3);float k=${DIST}/y;vec2 m=vec2(${CAMX}+(w.x-${CAMX})*k,${CAMZ}.+(w.z-${CAMZ}.)*k)+uP*(2.2/y-.35);
  vec2 q=vec2((m.x-uV.x)/(uV.y-uV.x),(m.y-uV.w)/(uV.z-uV.w));gl_Position=vec4(q*2.-1.,0.,1.);float bl=abs(1.-${DIST}/y)*22.+1.6;gl_PointSize=min(bl*uD,64.);a=(.35+.65*sin(uT*(.4+s.w)+s.w*40.)*.5+.3)*min(1.,9./(bl*bl)+.05);}`;
  const FQ = `#version 300 es
precision mediump float;in float a;out vec4 o;void main(){vec2 c=gl_PointCoord-.5;float d=length(c)*2.;float k=smoothstep(1.,.72,d)*(.7+.3*d);o=vec4(vec3(1.,.93,.82)*k*a*.5,0.);}`;

  function sh(t, s) { const x = gl.createShader(t); gl.shaderSource(x, s); gl.compileShader(x); if (!gl.getShaderParameter(x, gl.COMPILE_STATUS)) throw new Error('stage shader ' + gl.getShaderInfoLog(x)); return x; }
  function prog(a, b, attr) { const p = gl.createProgram(); gl.attachShader(p, sh(gl.VERTEX_SHADER, a)); gl.attachShader(p, sh(gl.FRAGMENT_SHADER, b)); gl.bindAttribLocation(p, 0, attr); gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error('stage link ' + gl.getProgramInfoLog(p)); return p; }
  function tex(unit, src, mip) { const t = gl.createTexture(); gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, t); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, src);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, unit === 4 ? gl.REPEAT : gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, mip ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR); if (mip) gl.generateMipmap(gl.TEXTURE_2D); return t; }
  function setTex(k, unit, src, mip) { if (T[k]) gl.deleteTexture(T[k]); T[k] = tex(unit, src, mip); }
  function glOn() { if (gl) return true; if (window.__noGL || /[?&]stage=0/.test(location.search)) return false;
    try { gl = cv.getContext('webgl2', { alpha: false, antialias: false, depth: false, stencil: false, powerPreference: 'low-power' }); if (!gl) return false;
      P = prog(VS, FS, 'p'); Q = prog(VQ, FQ, 's'); for (const k of ['uB', 'uF', 'uH', 'uR', 'uN', 'uFr', 'uHf', 'uV', 'uP', 'uK', 'uT', 'uL', 'uS', 'uHas', 'uFx', 'uA', 'uC', 'uW']) U[k] = gl.getUniformLocation(P, k); for (const k of ['uV', 'uP', 'uT', 'uD']) UQ[k] = gl.getUniformLocation(Q, k);
      const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); P.buf = b;
      const n = 84, a = new Float32Array(n * 4); let s = 9; const r = () => (s = (s * 16807) % 2147483647) / 2147483647; for (let i = 0; i < n; i++) { a[i * 4] = r() * 6 - 4; a[i * 4 + 1] = i < 22 ? 1 + r() * 1.2 : 2.2 + r() * 5; a[i * 4 + 2] = r() * 3.4; a[i * 4 + 3] = r(); } dust = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, dust); gl.bufferData(gl.ARRAY_BUFFER, a, gl.STATIC_DRAW); dust.n = n;
      cv.addEventListener('webglcontextlost', e => { e.preventDefault(); gl = null; T = {}; ready = false; cv.style.opacity = 0; cancelAnimationFrame(raf); raf = 0; });
      return true; } catch (e) { console.warn('title stage', e); gl = null; return false; } }

  /* the player's name as road lettering for the walkway: R = the name, G = the pattern between names */
  function lettering(name) { const c = document.createElement('canvas'); c.width = 512; c.height = 1024; const x = c.getContext('2d'); x.fillStyle = '#000'; x.fillRect(0, 0, 512, 1024);
    x.fillStyle = '#0f0'; for (let i = 0; i < 4; i++) { const y = 716 + i * 62; x.beginPath(); x.moveTo(256, y); x.lineTo(470, y + 74); x.lineTo(470, y + 104); x.lineTo(256, y + 30); x.lineTo(42, y + 104); x.lineTo(42, y + 74); x.closePath(); x.fill(); }
    x.fillRect(18, 0, 6, 1024); x.fillRect(488, 0, 6, 1024);
    x.fillStyle = '#f00'; x.globalCompositeOperation = 'lighter'; x.textAlign = 'center'; x.textBaseline = 'alphabetic'; x.font = "400 400px 'Bebas Neue'"; const n = String(name || 'TOPS').toUpperCase().slice(0, 14), w = Math.max(1, x.measureText(n).width); x.save(); x.translate(256, 676); x.scale(430 / w, 640 / 280); x.fillText(n, 0, 0); x.restore(); return c; }

  function measure() { const W = el.clientWidth, H = el.clientHeight; if (!W || !H) return null; const f = W / H < .8 ? 'tall' : 'wide', F = FR[f], w = F[0], h = F[1] - F[2], s = Math.max(W / w, H / h);
    /* px per metre; hung from the top; on a wide screen the figure keeps to the right-hand 68% */
    const vw = W / s, vh = H / s; let x0 = F[3] - vw / 2; if (f === 'wide') x0 = Math.min(F[3] + w / 2 - vw, Math.max(F[3] - w / 2, -vw * (o && o.at || .70))); const top = F[1]; return { f, F, s, W, H, v: [x0, x0 + vw, top, top - vh] }; }
  const kOf = () => o.k || (o.who === 'group' ? (geo.f === 'tall' ? .47 : .90) : geo.f === 'tall' ? (geo.H < 740 ? 1.1 : 1.2) : 1.22);
  function hf() { const F = FR[o.who === 'group' ? 'group' : 'hero'], k = kOf(); /* a smaller k is the same figure standing further back on the walkway */ const dx = o.who === 'group' ? (geo.f === 'tall' ? -.165 : -.06) : geo.f === 'tall' ? .06 : 0, X = x => CAMX + (x - CAMX) * k + dx, dz = o.who === 'group' && geo.f === 'tall' && geo.H < 740 ? .17 : o.who === 'group' ? 0 : geo.f === 'tall' ? (geo.H < 740 ? -.05 : -.12) : -.13 /* short phones: the four stand higher, clear of the words */, Z = z => CAMZ + (z - CAMZ) * k + dz; return [X(F[3] - F[0] / 2), Z(F[1]), F[0] * k, (F[1] - F[2]) * k]; }
  function plain() { const g = geo, F = g.F, px = (x, z) => [(x - g.v[0]) * g.s, (g.v[2] - z) * g.s]; let a = px(F[3] - F[0] / 2, F[1]); bg.style.cssText = `left:${a[0].toFixed(1)}px;top:${a[1].toFixed(1)}px;width:${(F[0] * g.s).toFixed(1)}px;height:${((F[1] - F[2]) * g.s).toFixed(1)}px`;
    if (o.who) { const h = hf(); a = px(h[0], h[1]); fig.style.cssText = `left:${a[0].toFixed(1)}px;top:${a[1].toFixed(1)}px;width:${(h[2] * g.s).toFixed(1)}px;height:${(h[3] * g.s).toFixed(1)}px`; } }
  function make() { if (el) return; el = document.createElement('div'); el.className = 'lkt-stage'; el.setAttribute('aria-hidden', 'true'); bg = new Image(); bg.alt = ''; fig = new Image(); fig.alt = ''; fig.className = 'lkt-fig'; cv = document.createElement('canvas'); el.append(bg, fig, cv);
    addEventListener('resize', () => { if (o) { const f = geo && geo.f; geo = measure(); if (!geo) return; plain(); size(); if (geo.f !== f) load(); } });
    addEventListener('pointermove', e => { if (e.pointerType === 'mouse') aim = [(e.clientX / innerWidth - .5) * 2, (e.clientY / innerHeight - .5) * 2]; }, { passive: true });
    document.addEventListener('visibilitychange', () => { if (document.hidden) stop(); else wake(); }); }
  function size() { if (!gl || !geo) return; const r = Math.min(devicePixelRatio || 1, 2) * dpr; cv.width = Math.round(geo.W * r); cv.height = Math.round(geo.H * r); }
  async function load() { const g = ++gen, sc = o.scene, f = geo.f, who = o.who, b = `${sc}_${f}`; ready = false;
    bg.src = ASSET(D + b + '.webp'); fig.hidden = !who; if (who) fig.src = ASSET(D + 'hero_' + who + '.webp');
    if (still() && !/[?&]stage=1/.test(location.search)) return; if (!glOn()) return;
    try { const none = () => null; const [B, F, H, R] = await Promise.all([img(b + '.webp'), img(b + '_fx.webp').catch(none), who ? img('hero_' + who + '.webp').catch(none) : null, who ? img('hero_' + who + '_rim.webp').catch(none) : null]);
      try { await document.fonts.load("400 100px 'Bebas Neue'", 'TOPS'); } catch (e) {}
      if (g !== gen || !gl) return; const px = (() => { const c = document.createElement('canvas'); c.width = c.height = 2; return c; })();
      setTex('B', 0, B, true); setTex('F', 1, F || px); setTex('H', 2, H || px, !!H); setTex('R', 3, R || px); setTex('N', 4, lettering(o.name), true); T.has = !!H; T.fx = !!F; size(); ready = true; t0 = performance.now(); lit = o.lit || 0; wake(); } catch (e) { console.warn('title stage art', e); } }
  function draw(now) { raf = requestAnimationFrame(draw); if (!el.isConnected) return stop();/* taken off the page: this used to run on, all match long, after a trip to the background */ if (!ready || !gl || !o) return; if (now - last < 31) return; const dt = Math.min(.1, (now - last) / 1000); last = now; if (!el.offsetParent && !el.getClientRects().length) return stop();
    /* step the resolution down once if this phone can't hold it */ if (++frames > 20 && frames < 200) { slow += dt > .055 ? 1 : 0; if (slow > 60 && dpr > .6) { dpr = .6; slow = 0; size(); } }
    const t = (now - t0) / 1000 + 20; lit = Math.min(1, lit + dt / 1.5); const e = lit * lit * (3 - 2 * lit), g = geo.v, K = o.scene === 'kauri';
    const ta = [Math.sin(t * .21) * .055 + aim[0] * .05, Math.sin(t * .17 + 1) * .012 + aim[1] * .015]; par[0] += (ta[0] - par[0]) * Math.min(1, dt * 2.5); par[1] += (ta[1] - par[1]) * Math.min(1, dt * 2.5);
    const hit = lit < 1 ? Math.sin(Math.PI * lit) * .9 : 0, ka = (.42 + .34 * Math.sin(t * .47)) * e + hit, kb = (.42 + .34 * Math.sin(t * .39 + 2.4)) * e + hit * .7;
    gl.viewport(0, 0, cv.width, cv.height); gl.disable(gl.BLEND); gl.useProgram(P); gl.bindBuffer(gl.ARRAY_BUFFER, P.buf); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    [['B', 'uB'], ['F', 'uF'], ['H', 'uH'], ['R', 'uR'], ['N', 'uN']].forEach(([k, u], i) => { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, T[k]); gl.uniform1i(U[u], i); });
    gl.uniform4f(U.uFr, ...geo.F); gl.uniform4f(U.uHf, ...(o.who ? hf() : [0, 0, 1, 1])); gl.uniform4f(U.uV, ...g); const pk = K ? .3 : 1; /* the pub is sharp from front to back: a big shift would tear its edges */ gl.uniform2f(U.uP, par[0] * pk, par[1] * pk); gl.uniform3f(U.uK, ka, kb, .55 + .45 * e); gl.uniform3f(U.uC, ...(K ? [1, .56, .24] : [.80, .90, 1])); gl.uniform1f(U.uW, K ? 0 : 1); gl.uniform1f(U.uT, t); gl.uniform1f(U.uL, e); gl.uniform1f(U.uS, CAMZ); gl.uniform1f(U.uHas, T.has ? 1 : 0); gl.uniform1f(U.uFx, T.fx ? 1 : 0); gl.uniform1f(U.uA, K ? 0 : e * (o.walk == null ? 1 : o.walk));
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); gl.useProgram(Q); gl.bindBuffer(gl.ARRAY_BUFFER, dust); gl.vertexAttribPointer(0, 4, gl.FLOAT, false, 0, 0); gl.uniform4f(UQ.uV, ...g); gl.uniform2f(UQ.uP, par[0], par[1]); gl.uniform1f(UQ.uT, t); gl.uniform1f(UQ.uD, cv.width / geo.W); gl.drawArrays(gl.POINTS, 0, dust.n);
    if (cv.style.opacity !== '1') cv.style.opacity = 1; }
  function wake() { if (!raf && ready && o && el.isConnected && !document.hidden) { last = 0; raf = requestAnimationFrame(draw); } }
  function stop() { cancelAnimationFrame(raf); raf = 0; }
  const same = (a, b) => a && b && ['scene', 'who', 'name', 'k', 'at'].every(k => a[k] === b[k]);
  window.TOPS_STAGE = { WHO, show(host, opt) { make(); opt = Object.assign({ scene: 'palace', who: null, name: 'TOPS' }, opt); if (opt.who && FIG.indexOf(opt.who) < 0) opt.who = 'group';
      const moved = el.parentNode !== host; if (moved) host.prepend(el); const was = o; o = opt; const g = measure(); if (!g) { o = was && same(was, opt) ? was : opt; setTimeout(() => { if (o === opt && el.parentNode === host) this.show(host, opt); }, 120); return; } const f = geo && geo.f; geo = g; plain();
      if (!same(was, opt) || f !== g.f || !bg.getAttribute('src')) { cv.style.opacity = 0; load(); } else { size(); wake(); } },
    hide() { stop(); if (el) el.remove(); }, free() { stop(); if (gl) { try { gl.getExtension('WEBGL_lose_context').loseContext(); } catch (e) {} } }, state: () => ({ ready, gl: !!gl, o, f: geo && geo.f, dpr, frames }) };
})();
