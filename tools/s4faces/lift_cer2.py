import sys
f=sys.argv[1];s=open(f).read()
R=[
("    C: (k) => ({ pos: [-.2 + .14 * k, .78 + .1 * k, 3.95 - .45 * k], look: [-.1, 1.45, 0], fov: 44 }),",
 "    C: (k) => ({ pos: [-.2 + .14 * k, .78 + .1 * k + .12 * l2c(), 3.95 - .45 * k + .55 * l2c()], look: [-.1, 1.45 + .26 * l2c(), 0], fov: 44 }),"),
("    E: (k) => ({ pos: [-.12 - .45 * Math.sin(k * 1.1), .88 + .16 * k, 3.5 + .3 * k], look: [-.08, 1.5, 0], fov: 44 }),",
 "    E: (k) => ({ pos: [-.12 - .45 * Math.sin(k * 1.1), .88 + .16 * k + .12 * l2c(), 3.5 + .3 * k + .55 * l2c()], look: [-.08, 1.5 + .26 * l2c(), 0], fov: 44 }),   // l2c: Director doc 100, framed for the trophy over the head"),
# the visual head top (head, hair, cap meshes on the Head bone), not the bone end
("const h = tr.userData.h || .3, half = l2Half(tr) * s, gripY = .035 * h * s, top = W(B.HeadTop_End ? 'HeadTop_End' : 'Head');",
 "const h = tr.userData.h || .3, half = l2Half(tr) * s, gripY = .035 * h * s, top = l2Top(B, U) || W(B.HeadTop_End ? 'HeadTop_End' : 'Head');"),
("  function l2Setup(C, B) {",
 "  function l2Top(B, U) {   // the top of the head as drawn: the highest point of the head, hair and cap meshes (the toy head is far bigger than the bone)\n    const bx = new T.Box3(); B.Head.children.forEach(c => { if (c.name === 's3part' || c.isMesh) bx.expandByObject(c); }); if (bx.isEmpty()) return null; const p = B.Head.getWorldPosition(new T.Vector3()); p.addScaledVector(U, bx.max.y - p.y); return p; }\n  const l2c = () => (L2ON && CER && CER.cfg && CER.cfg.kind !== 'pub' ? 1 : 0);\n  function l2Setup(C, B) {"),
]
for a,b in R:
  c=s.count(a);assert c==1,(c,a[:60]);s=s.replace(a,b)
# hair pad now only the clear air (the hair/cap is in the box)
a="const ctr = top.clone().addScaledVector(U, L2.hair + .07 + gripY)"
assert s.count(a)==1;s=s.replace(a,"const ctr = top.clone().addScaledVector(U, .07 + gripY)")
a="pad: +(L2.hair + .07).toFixed(3)";assert s.count(a)==1;s=s.replace(a,"pad: .07")
open(f,'w').write(s);print('ok')
