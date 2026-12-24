# The player's face and body for the payoff screens, in look-cast's own studio (light, lens, shirt, grade: blender/jobs/cast.py), with look-acting's sculpted faces.
#   python jobs/moods.py key=hayden [moods=joy,roar,gut] [samples=384] [w=0]
# Reads blender/moods/<key>_<mood>.glb: that player's own model with the expression set (made from blender/lib/faceshape.py; kept on the render branch, never shipped).
# Out: <key>_<mood>.webp and _shirt.webp, the same frame and format as the cast's 'win', so tc/look/10cast.js recolours them.
import sys, os, math, json, shutil
A0 = dict(a.split('=', 1) for a in sys.argv[1:] if '=' in a); KEY = A0['key']; MOODS = A0.get('moods', 'joy,roar,gut').split(','); HERE = os.path.dirname(os.path.abspath(__file__))
sys.argv = [sys.argv[0], 'keys=' + KEY, 'samples=' + A0.get('samples', '384'), 'w=' + A0.get('w', '0'), 'chars=/tmp/moods_in']; sys.path[:0] = [HERE, os.path.join(HERE, '..', 'lib')]
import cast as C, bpy
os.makedirs('/tmp/moods_in', exist_ok=True); D, aim, turn, hand, curl, roll_hand, thumb_over, rx, ry, rz = C.D, C.aim, C.turn, C.hand, C.curl, C.roll_hand, C.thumb_over, C.rx, C.ry, C.rz
for k in MOODS: C.SIZE[k] = (1080, 1620); C.QUAL[k] = 90


def mouth(m):
    """the inside of the mouth: its own painted colours, wet; it answers the studio's switches like every other material and is never shirt"""
    nt = m.node_tree; N, K = nt.nodes, nt.links; N.clear(); a = N.new('ShaderNodeVertexColor'); a.layer_name = bpy.data.meshes[0].color_attributes[0].name if 0 else ''; p = N.new('ShaderNodeBsdfPrincipled'); K.new(a.outputs[0], p.inputs['Base Color']); p.inputs['Roughness'].default_value = .28; p.inputs['Specular IOR Level'].default_value = .4
    g = N.new('ShaderNodeValue'); g.name = 'GREY'; v = N.new('ShaderNodeValue'); v.name = 'MASK'; g.outputs[0].default_value = v.outputs[0].default_value = 0.; e = N.new('ShaderNodeEmission'); e.inputs[1].default_value = 0.; mx = N.new('ShaderNodeMixShader'); K.new(v.outputs[0], mx.inputs[0]); K.new(p.outputs[0], mx.inputs[1]); K.new(e.outputs[0], mx.inputs[2]); o = N.new('ShaderNodeOutputMaterial'); K.new(mx.outputs[0], o.inputs[0])
    for i in (0, 1):
        for n in ('EYE%d' % i, 'CAT%d' % i): N.new('ShaderNodeCombineXYZ').name = n


def material(F):
    """cast.material, with the mouth taken out first and handed back after"""
    took = []
    for o in F.meshes:
        for i, m in enumerate(o.data.materials):
            if m and 'mouth' in m.name.lower(): took.append((o, i, m)); o.data.materials[i] = next(q for q in o.data.materials if q and 'mouth' not in q.name.lower())
    _mat(F)
    for o, i, m in took: mouth(m); o.data.materials[i] = m; F.mats.append(m)


def pose(F, kind):
    if kind not in MOODS: return _pose(F, kind)
    C.WINPOSE[F.key] = 'both' if kind == 'roar' else 'pump'
    if kind in ('joy', 'roar'):
        _pose(F, 'win')
        if kind == 'roar': turn(F, 'Spine2', rx(4)); turn(F, 'Head', rx(4)); settle(F)      # chest out, chin up: it comes from the belly
        return
    # gutted: the weight on one leg, shoulders dropped and rolled in, arms dead, the head hanging to one side. The face still turns to the lens
    _pose(F, 'bust'); C.legs(F, ((-.09, -1, .02), (-.02, -1, -.06)), ((.15, -1, .10), (.05, -1, -.05))); wide = .06 if F.key in ('tgaz', 'tpita') else 0.
    turn(F, 'Spine', rx(-5)); turn(F, 'Spine1', rx(-6)); turn(F, 'Spine2', rx(-7) @ ry(2))
    for s, k in (('Right', -1), ('Left', 1)):
        if s + 'Shoulder' in F.B: turn(F, s + 'Shoulder', ry(k * 7))
        aim(F, s + 'Arm', s + 'ForeArm', D(k * (.20 + wide * 2), -.97, .16)); aim(F, s + 'ForeArm', s + 'Hand', D(k * .04, -.97, .24)); hand(F, s, D(-k * .05, -.97, .20)); roll_hand(F, s, D(-k * .30, .1, 1.), .4); curl(F, s, C.SOFT)
    turn(F, 'Neck', rx(2) @ rz(4)); turn(F, 'Head', rx(3) @ ry(6) @ rz(5)); F.root.rotation_euler = (0, 0, math.radians(-15)); C.up(); settle(F)


def settle(F):
    F.root.location = (0, 0, 0); C.up(); dg = bpy.context.evaluated_depsgraph_get(); dg.update(); z = min((o.matrix_world @ v.co).z for o in F.meshes for v in o.evaluated_get(dg).data.vertices); F.root.location.z -= z; C.up(); dg.update(); C.eyes(F, dg)


_mat, _pose, _frame = C.material, C.pose, C.frame; C.material, C.pose = material, pose
def frame(F, kind, zoom=None):
    C.SIZE['win'] = (1080, 1620); return _frame(F, 'win' if kind in MOODS else kind, zoom)
C.frame = frame; META = {}
for k in MOODS:
    shutil.copy(os.path.join(HERE, '..', 'moods', '%s_%s.glb' % (KEY, k)), '/tmp/moods_in/%s.glb' % KEY); C.KINDS = [k]; C.run(KEY); META.update(json.load(open(os.path.join(C.OUT, KEY + '.json'))))
json.dump(META, open(os.path.join(C.OUT, KEY + '_moods.json'), 'w')); os.remove(os.path.join(C.OUT, KEY + '.json')); print('MOODS DONE', META)
