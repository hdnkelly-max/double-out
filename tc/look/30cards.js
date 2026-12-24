/* TOPS LOOK · 30 collectible cards (branch look-cards). Each card is a miniature in a box with a printed label.
   Art: blender/cards -> s4/look/cards/<id>.webp (750 x 1050), t/<id>.webp (300 x 420 thumb), d/<id>.webp (alpha = how near: keeps foil off the subject, drives the depth shift).
   Card numbers, sets, rarities, rewards and what you own all stay in TC_DATA and the save: this file only draws.
   window.TOPS_CARD
     .render(el, id, size, opts)  puts a card in el. size: px or a CSS length (width). opts: { face: 'front' | 'back', live: true | false, owned: n }
                                  -> { el, flip(on), tilt(x, y), destroy() }   x, y from -1 to 1. live = the real-print shader (one or two on screen at a time); default from 220 px up
     .html(id, cls)               the same card as a string for grids (thumb, no shader)
     .url(id, 't' | 'd' | '')     picture address      .make(def) .fill(el, def)  used by tc/cards.js */
(function (root) {
  'use strict';
  if (!root.TOPS_LOOK) return;
  const D = root.TC_DATA; if (!D) return;
  const BASE = 's4/look/cards/', BY = {}, FILE = { power: 'taylor', nuke: 'littler', green: 'mvg', kev_s4: 'kev' };
  D.CARDS.forEach(c => { BY[c.id] = c; });
  /* the build lists every file under s4/look (TOPS_LOOK_FILES). A card not re-shot yet keeps its old picture inside the new frame, so the binder is one set of cards either way */
  const F = new Set((root.TOPS_LOOK_FILES || []).filter(f => /^cards\//.test(f))), at = (id, k) => 'cards/' + (k ? k + '/' : '') + id + '.webp';
  const has = id => !!BY[id] && F.has(at(id, 't'));
  /* pictures shot with the moulding and the brass plate already in them (epic and legendary finals); the others get a plate drawn over them */
  const BOXED = new Set([]), boxed = d => BOXED.has(d.id);
  const ver = f => { const h = (root.TOPS_LV || {})['s4/look/' + f]; return 's4/look/' + f + (h ? '?v=' + h : ''); };
  /* k: 't' thumb, '' full size (falls back to the thumb until the big one has landed), 'd' nearness mask or null */
  const url = (id, k) => { if (!has(id)) return k === 'd' ? null : root.TOPS_S3_IMG ? root.TOPS_S3_IMG(BY[id].art) : BY[id].art; const f = at(id, k); return F.has(f) ? ver(f) : k === 'd' ? null : ver(at(id, 't')); };
  const RAR = { common: 'Common', uncommon: 'Uncommon', rare: 'Rare', epic: 'Epic', legendary: 'Legendary' };
  const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const still = () => { try { return matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { return false; } };
  /* one small stamp per set: [card stock colour, 24 px drawing] */
  const SET = {
    regulars: ['#1f4a33', 'M6 5h10v15H6zM16 8h3v7h-3M6 9h10'], venues: ['#5a2a1c', 'M3 11l9-6 9 6M5 10v10h14V10M10 20v-6h4v6'], moments: ['#7a5214', 'M12 3l2.6 6 6.4.5-4.9 4.2 1.5 6.3L12 16.600l-5.600 3.400 1.500-6.300L3 9.500 9.400 9z'],
    disasters: ['#6e1a1c', 'M5 5l14 14M19 5L5 19'], kit: ['#33393f', 'M4 20l9-9M12 8l4 4M15 9l1-5 4 4-5 1z'], legends: ['#4a3410', 'M4 18h16M4 18L3 8l5 4 4-7 4 7 5-4-1 10'], nineclub: ['#4a3410', 'M16 9.500a4 4 0 1 0-8 0 4 4 0 0 0 8 0zM16 9.500c0 5-2 8-6 10.500'],
    exhibitions: ['#5a1f24', 'M3 8h18v3a2 2 0 0 0 0 3v3H3v-3a2 2 0 0 0 0-3zM14 8v9'], tnbc: ['#14525c', 'M3 12c4-6 10-6 14 0-4 6-10 6-14 0zM17 12l4-4v8zM7.500 11.500v.1'], pubrules: ['#4a2440', 'M6 4h12v16H6zM9 9h6M9 13h6'], road: ['#2a3a5a', 'M9 20l2-16M15 20L13 4M12 8v2M12 14v2'],
    doubles: ['#7a1a1c', 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM12 7a5 5 0 1 0 0 10 5 5 0 0 0 0-10z'], kiwi: ['#24482f', 'M5 20C8 12 12 7 19 4M8 14l-4-1M10 11L7 8M13 8l-1-4M10 14l5 1M13 11l5 0'], tour: ['#1f3a6a', 'M4 8h16v11H4zM9 8V5h6v3M4 13h16'],
    s4_boys_trip: ['#145a4a', 'M3 15h18l-3 4H6zM12 15V4l6 8h-6'], s4_big_night_out: ['#46206a', 'M19 14A8 8 0 1 1 10 5a6.500 6.500 0 0 0 9 9z'], s4_home_sweet_home: ['#6a4a1c', 'M4 11l8-7 8 7v9H4zM10 20v-5h4v5'], s4_tui_downs: ['#16425a', 'M4 13c3-6 9-7 13-4l4-1-3 4c0 5-5 7-9 6l-4 2 1-4'],
    s4_big_stage: ['#5a1f7a', 'M12 3v5M5 6l3 4M19 6l-3 4M4 20h16M7 20a5 5 0 0 1 10 0'], s4_after_dark: ['#6a1238', 'M12 20S4 15 4 9.500A4 4 0 0 1 12 8a4 4 0 0 1 8 1.500C20 15 12 20 12 20z'] };
  const stamp = s => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${(SET[s] || SET.kit)[1]}"/></svg>`;
  /* the label is as wide as the card less its margins: size the name to fit it (Bebas runs about .4 em a letter) */
  const nameK = n => Math.min(.118, .685 / (Math.max(4, String(n).length) * .398)).toFixed(4);

  /* a player's card in the grid says the surname only; the first name comes back on the big card */
  const PRO = d => (d.set === 'legends' || /^bs_(clayton|aspinall|heta)$/.test(d.id)) && / /.test(d.name), short = d => PRO(d) ? d.name.slice(d.name.indexOf(' ') + 1) : d.name;
  const nameH = d => PRO(d) ? `<span class="tk-fn">${esc(d.name.slice(0, d.name.indexOf(' ') + 1))}</span>${esc(short(d))}` : esc(d.name);
  function front(d, thumb) {
    const c = d ? d.set : '', id = d && d.id;
    return `<div class="tc__art">${d && d.art ? `<img class="tk-img" src="${url(id, thumb ? 't' : '')}" alt="" decoding="async"${thumb ? ' loading="lazy"' : ''}>` : ''}</div><div class="tc__holo"></div><div class="tc__glare"></div><div class="tc__sweep"></div><div class="tk-rim"></div>
      <div class="tc__plate"><i class="tk-em">${d ? stamp(c) : ''}</i><div class="tc__name">${d ? nameH(d) : ''}</div><div class="tc__meta"><span class="tc__set">${d ? setLine(d) : ''}</span><span class="tc__rar">${d ? RAR[d.rarity] : ''}</span></div></div>`;
  }
  const setLine = d => `No. ${String(d.no).padStart(3, '0')}<span class="tc__setname"> · ${esc(d.setName || d.set)}</span>`;
  const mask = d => url(d.id, 'd'), vars = d => `--sc:${(SET[d.set] || SET.kit)[0]};--nk:${nameK(d.name)};--nks:${nameK(short(d))}${mask(d) ? `;--dm:url(${mask(d)})` : ''}`;
  function make(def, thumb) {
    const c = document.createElement('div'); c.className = 'tc tk'; c.dataset.r = def ? def.rarity : 'common';
    c.innerHTML = `<div class="tc__tag"></div><div class="tc__inner"><div class="tc__face tc__back"></div><div class="tc__face tc__front">${front(null)}</div></div>`;
    if (def) fill(c, def, thumb); hand(c); return c;
  }
  function fill(c, d, thumb) {
    c.dataset.r = d.rarity; c.dataset.id = d.id; const f = c.querySelector('.tc__front'); f.innerHTML = front(d, thumb); const s = c.style; s.setProperty('--sc', (SET[d.set] || SET.kit)[0]); s.setProperty('--nk', nameK(d.name)); s.setProperty('--nks', nameK(short(d))); if (mask(d)) s.setProperty('--dm', `url(${mask(d)})`); else s.removeProperty('--dm'); c.classList.toggle('tk-boxed', boxed(d));
    const im = f.querySelector('.tk-img'); if (im) im.addEventListener('error', () => { im.src = d.art; }, { once: true });
  }
  const html = (id, cls) => { const d = BY[id]; if (!d) return ''; return `<div class="tc tk is-flipped is-mini${boxed(d) ? ' tk-boxed' : ''} ${cls || ''}" data-r="${d.rarity}" data-id="${d.id}" style="${vars(d)}"><div class="tc__inner"><div class="tc__face tc__front">${front(d, true)}</div></div></div>`; };

  /* ---------- the print: one small shader does the depth shift and the finish (matte, spot gloss, silver foil, cracked-ice holo, embossed gold) ---------- */
  const VS = 'attribute vec2 p;varying vec2 v;void main(){v=vec2(p.x*.5+.5,.5-p.y*.5);gl_Position=vec4(p,0.,1.);}';
  const FS = `precision highp float;varying vec2 v;uniform sampler2D A,M;uniform vec2 T;uniform float R,t;
  float h1(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
  vec2 h2(vec2 p){float n=h1(p);return vec2(n,h1(p+n+3.7));}
  float dep(vec2 p){return texture2D(M,p).a;}
  float lum(vec3 c){return dot(c,vec3(.3,.59,.11));}
  vec3 hue(float h){return clamp(abs(fract(h+vec3(0.,.667,.333))*6.-3.)-1.,0.,1.);}
  vec3 ice(vec2 p,out float e){vec2 g=floor(p),f=fract(p);float a=9.,b=9.;vec2 id=g;for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){vec2 o=vec2(float(x),float(y));vec2 q=o+h2(g+o)-f;float d=dot(q,q);if(d<a){b=a;a=d;id=g+o;}else if(d<b)b=d;}e=sqrt(b)-sqrt(a);return vec3(h2(id),h1(id+9.1));}
  void main(){
    vec2 p=v,k=T*vec2(.020,.016);float d=dep(p);p+=k*(d-.55);d=dep(p);p=v+k*(d-.55);
    vec3 c=texture2D(A,p).rgb;float fg=smoothstep(.40,.66,d),bg=1.-fg,L=lum(c);
    vec2 px=vec2(1.6/750.,1.6/1050.);float hx=lum(texture2D(A,p+vec2(px.x,0.)).rgb)-lum(texture2D(A,p-vec2(px.x,0.)).rgb),hy=lum(texture2D(A,p+vec2(0.,px.y)).rgb)-lum(texture2D(A,p-vec2(0.,px.y)).rgb);
    vec3 n=normalize(vec3(-hx*1.6,-hy*1.6,1.));vec3 l=normalize(vec3(-.35+T.x*1.1,-.55+T.y*1.1,.9));
    float band=smoothstep(.17,0.,abs(dot(v-.5,vec2(.86,.5))-T.x*.62+T.y*.30));
    float sp=pow(max(0.,dot(n,normalize(l+vec3(0.,0.,1.)))),26.);
    if(R<.5){c*=1.+.16*dot(T,v-.5);c+=(h1(floor(v*vec2(750.,1050.)*.5))-.5)*.022;}
    else if(R<1.5){c+=fg*(band*.20+sp*.10)*(0.35+L);c*=1.+.10*dot(T,v-.5);}
    else if(R<2.5){float br=.86+.14*h1(vec2(floor(v.y*640.),3.));float s=pow(.5+.5*sin(dot(v,vec2(5.2,-3.1))-T.x*5.5+T.y*3.),3.)*br;c+=bg*vec3(.74,.86,1.)*s*(.10+.62*L);c+=bg*band*vec3(.8,.9,1.)*.16;c+=fg*band*.07;}
    else if(R<3.5){float e;vec3 id=ice(v*vec2(9.,12.6)+2.,e);vec2 dr=normalize(id.xy-.5+.001);float g=pow(max(0.,cos(dot(T,dr)*5.5+id.z*6.283+t*.25)),5.);vec3 rb=hue(id.z*.5+dot(T,dr)*.9+dot(v,vec2(.8,.55)));float line=smoothstep(.05,.0,e);c+=bg*rb*(.05+.42*g)*(.24+1.05*L);c+=bg*line*rb*.20*(.3+L);c+=bg*band*.14*vec3(1.);c+=fg*band*.05;}
    else{vec2 q=v*vec2(94.,132.);vec2 i=floor(q);vec2 r2=h2(i);vec2 f=fract(q)-.5-(r2-.5)*.6;float r=h1(i+5.);float w=pow(max(0.,cos(dot(T,normalize(r2-.5+.001))*7.+r*6.283+t*.9)),22.);float fl=step(.62,r)*w*smoothstep(.34,.0,length(f));c+=bg*fl*vec3(1.,.86,.52)*1.25;
      c+=bg*pow(.5+.5*sin(dot(v,vec2(4.2,-3.4))-T.x*5.+T.y*3.),4.)*vec3(1.,.70,.28)*(.05+.60*L);
      float fr=1.-step(.036,v.x)*step(v.x,.964)*step(.026,v.y)*step(v.y,.795);c+=fr*(band*.42*(.25+L)+sp*.16*L)*vec3(1.,.84,.52);c+=(1.-fr)*fg*band*.06;}
    gl_FragColor=vec4(c,1.);}`;
  /* no nearness mask with this picture: take everything but the corners as near, so foil never lies on a face */
  let soft = ''; const SOFT = () => { if (soft) return soft; const c = document.createElement('canvas'); c.width = 60; c.height = 84; const x = c.getContext('2d'), g = x.createRadialGradient(0, 0, 0, 0, 0, 1); g.addColorStop(0, 'rgba(255,255,255,.8)'); g.addColorStop(.78, 'rgba(255,255,255,.8)'); g.addColorStop(1, 'rgba(255,255,255,.15)'); x.fillStyle = 'rgba(255,255,255,.15)'; x.fillRect(0, 0, 60, 84); x.globalCompositeOperation = 'copy'; x.setTransform(29, 0, 0, 48, 30, 48); x.fillStyle = g; x.fillRect(-2, -2, 4, 4); return soft = c.toDataURL(); };
  const LV = { common: 0, uncommon: 1, rare: 2, epic: 3, legendary: 4 }, LIVE = [];
  function live(card, d) {
    const art = card.querySelector('.tc__art'); if (!art || !d.art || card._gl) return null;
    const cv = document.createElement('canvas'); cv.className = 'tk-gl'; cv.width = 750; cv.height = 1050; let g; try { g = cv.getContext('webgl', { alpha: false, antialias: false, powerPreference: 'low-power' }); } catch (e) {} if (!g) return null;
    while (LIVE.length > 1) LIVE.shift().stop();
    const sh = (ty, s) => { const o = g.createShader(ty); g.shaderSource(o, s); g.compileShader(o); return o; }, P = g.createProgram(); g.attachShader(P, sh(g.VERTEX_SHADER, VS)); g.attachShader(P, sh(g.FRAGMENT_SHADER, FS)); g.linkProgram(P); if (!g.getProgramParameter(P, g.LINK_STATUS)) { try { console.warn('card print', g.getProgramInfoLog(P) || g.getShaderInfoLog(g.getAttachedShaders(P)[1])); } catch (e) {} return null; }
    g.useProgram(P); g.bindBuffer(g.ARRAY_BUFFER, g.createBuffer()); g.bufferData(g.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), g.STATIC_DRAW); g.enableVertexAttribArray(0); g.bindAttribLocation(P, 0, 'p'); g.vertexAttribPointer(g.getAttribLocation(P, 'p'), 2, g.FLOAT, false, 0, 0);
    const U = n => g.getUniformLocation(P, n), uT = U('T'), ut = U('t'); g.uniform1i(U('A'), 0); g.uniform1i(U('M'), 1); g.uniform1f(U('R'), LV[d.rarity] || 0);
    let on = true, raf = 0, n = 0, x = 0, y = 0, tx = 0, ty = 0, held = 0, shown = false, last = 0; const t0 = performance.now(), calm = still();
    const tex = (i, u) => { const im = new Image(); im.decoding = 'async'; im.onload = () => { if (!on) return; g.activeTexture(g.TEXTURE0 + i); g.bindTexture(g.TEXTURE_2D, g.createTexture()); g.pixelStorei(g.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); g.texImage2D(g.TEXTURE_2D, 0, g.RGBA, g.RGBA, g.UNSIGNED_BYTE, im); [[g.TEXTURE_WRAP_S, g.CLAMP_TO_EDGE], [g.TEXTURE_WRAP_T, g.CLAMP_TO_EDGE], [g.TEXTURE_MIN_FILTER, g.LINEAR], [g.TEXTURE_MAG_FILTER, g.LINEAR]].forEach(q => g.texParameteri(g.TEXTURE_2D, q[0], q[1])); if (++n === 2) raf = requestAnimationFrame(draw); }; im.src = u; };
    tex(0, url(d.id)); tex(1, mask(d) || SOFT());
    function draw(now) {
      if (!on) return; if (!card.isConnected && now - t0 > 1500) { h.stop(); return; }
      const s = (now - t0) / 1000; if (!held && !calm) { tx = Math.sin(s * .62) * .42; ty = Math.cos(s * .47) * .34; } x += (tx - x) * .14; y += (ty - y) * .14;
      if (now - last > 15) { last = now; g.uniform2f(uT, x, y); g.uniform1f(ut, calm ? 0 : s); g.drawArrays(g.TRIANGLES, 0, 3); card.style.setProperty('--gx', (50 + x * 60).toFixed(1) + '%'); card.style.setProperty('--gy', (40 + y * 60).toFixed(1) + '%'); }
      if (!shown) { shown = true; art.appendChild(cv); requestAnimationFrame(() => cv.classList.add('in')); }
      if (calm && !held && Math.abs(tx - x) + Math.abs(ty - y) < .002) { raf = 0; return; } raf = requestAnimationFrame(draw);
    }
    const h = card._gl = { set(a, b) { held = 1; tx = Math.max(-1, Math.min(1, a)); ty = Math.max(-1, Math.min(1, b)); if (!raf && n === 2 && on) raf = requestAnimationFrame(draw); }, free() { held = 0; if (calm) { tx = ty = 0; } if (!raf && n === 2 && on) raf = requestAnimationFrame(draw); }, stop() { if (!on) return; on = false; cancelAnimationFrame(raf); const i = LIVE.indexOf(h); if (i >= 0) LIVE.splice(i, 1); card._gl = null; try { cv.remove(); const q = g.getExtension('WEBGL_lose_context'); q && q.loseContext(); } catch (e) {} } };
    cv.addEventListener('webglcontextlost', e => { e.preventDefault(); h.stop(); }); LIVE.push(h); return h;
  }
  /* finger or mouse: the card turns up to 9 degrees and the light goes with it */
  function hand(c) {
    let down = false; const inn = c.querySelector('.tc__inner');
    const go = e => { const r = c.getBoundingClientRect(); if (!r.width) return; turn(c, inn, Math.max(-1, Math.min(1, ((e.clientX - r.left) / r.width - .5) * 2)), Math.max(-1, Math.min(1, ((e.clientY - r.top) / r.height - .5) * 2))); };
    const ok = () => c.dataset.inspect && c.classList.contains('is-flipped');
    const end = () => { if (!c.classList.contains('is-tilting')) return; down = false; c.classList.remove('is-tilting'); inn.style.transition = ''; inn.style.transform = ''; ['--gx', '--gy', '--fx', '--fy'].forEach(p => c.style.removeProperty(p)); c._gl && c._gl.free(); };
    c.addEventListener('pointerdown', e => { if (!ok()) return; down = true; try { c.setPointerCapture(e.pointerId); } catch (x) {} go(e); });
    c.addEventListener('pointermove', e => { if (down || (e.pointerType === 'mouse' && ok())) go(e); }); ['pointerup', 'pointercancel'].forEach(n => c.addEventListener(n, e => { if (e.pointerType !== 'mouse' || n === 'pointercancel') end(); else down = false; })); c.addEventListener('pointerleave', () => { if (!down) end(); });
    /* the detail view marks its card with data-inspect just after making it: start the print then */
    const print = () => { const d = BY[c.dataset.id]; if (d && c.dataset.inspect && c.isConnected && !c._gl && c.classList.contains('is-flipped')) live(c, d); }; if (!c.classList.contains('is-mini') && root.MutationObserver) { const mo = new MutationObserver(() => { mo.disconnect(); print(); }); mo.observe(c, { attributes: true, attributeFilter: ['data-inspect'] }); }   /* a pack marks its winner once it has turned */
    requestAnimationFrame(() => requestAnimationFrame(() => { const d = BY[c.dataset.id]; if (d && c.dataset.inspect && c.isConnected && !c._gl && c.classList.contains('is-flipped')) live(c, d); }));
  }
  function turn(c, inn, x, y) { c.classList.add('is-tilting'); inn.style.transition = 'transform 70ms linear'; inn.style.transform = `rotateY(${(c.classList.contains('is-flipped') ? 180 : 0) + x * 9}deg) rotateX(${-y * 9 * (c.classList.contains('is-flipped') ? -1 : 1)}deg)`; const s = c.style; s.setProperty('--gx', (50 + x * 50) + '%'); s.setProperty('--gy', (50 + y * 50) + '%'); s.setProperty('--fx', (50 + x * 50) + '%'); s.setProperty('--fy', (50 + y * 50) + '%'); c._gl && c._gl.set(x, y); }

  function render(el, id, size, o) {
    o = o || {}; const d = BY[id]; if (!el || !d) return null; const px = typeof size === 'number' ? size : 0, c = make(d, px > 0 && px <= 150); if (size) c.style.setProperty('--card-w', px ? px + 'px' : size); if (px && px <= 150) c.classList.add('is-mini'); if (o.face !== 'back') c.classList.add('is-flipped'); c.setAttribute('role', 'img'); c.setAttribute('aria-label', `${d.name}, ${RAR[d.rarity]}, card ${d.no}`);
    if (o.owned > 1) { const t = c.querySelector('.tc__tag'); t.textContent = '×' + o.owned; t.className = 'tc__tag is-dupe'; c.classList.add('show-tag'); }
    const lv = o.live != null ? o.live : !px || px >= 220; if (lv) c.dataset.inspect = '1'; el.appendChild(c); const inn = c.querySelector('.tc__inner');
    const h = { el: c, flip(on) { c.classList.toggle('is-flipped', on !== false); if (on !== false && lv && !c._gl) live(c, d); }, tilt(x, y) { if (x == null) { c.classList.remove('is-tilting'); inn.style.transform = ''; c._gl && c._gl.free(); } else turn(c, inn, x, y); }, destroy() { c._gl && c._gl.stop(); c.remove(); } };
    return h;
  }
  /* every place that asks for a card picture by its old address gets the new one (small screens' wall frames, shelves, recaps) */
  const M = /^(?:s3\/(?:v3\/)?)?assets\/cards\/art\/([\w-]+)\.webp(?:\?.*)?$/;
  root.TOPS_CARD_URL = p => { const m = M.exec(p); if (!m) return null; const id = FILE[m[1]] || m[1]; return has(id) ? url(id, 't') : null; };
  /* the reward under a card, as a thing you can see: worn pieces are ours (cards/r), flights and barrels come from the props range, a title is a brass plate with your new name on it */
  function reward(cos) {
    const o = D.COS && D.COS[cos]; if (!o) return ''; const f = 'cards/r/' + cos + '.webp', P = root.TOPS_PROPS, im = u => u ? `<span class="tk-rw"><img src="${esc(u)}" alt="" decoding="async"></span>` : '';
    if (F.has(f)) return im(ver(f));
    if (o.kind === 'title') return `<span class="tk-rw tk-plate" aria-hidden="true"><b>${esc(o.n)}</b></span>`;
    if (P && o.flight) return im(P.url('flights', o.flight));
    if (P && /^barrel_/.test(cos)) return im(P.url('parts', cos));
    return '';
  }
  root.TOPS_CARD = { on: true, render, html, make, fill, url, has, live, reward, SET, stamp };
})(window);
