"""Where the shirt is on every figure: one mask for the stills, cards, rest sets and props, so a colour never runs past the hem or down an arm.
  import castshirt; m = castshirt.mask(nt, col, key)            nt: the material's node tree; col: the base colour socket (sRGB texture output); returns a 0..1 socket
  m = castshirt.mask(nt, col, key, skin=socket)                 pass your own skin mask if you have a better one
Needs three point attributes on the mesh (any loader that follows cast.py has them): 'rest' (x, y, z in figure heights, feet at 0, front -y), 'whead' (weight of Head bones), 'warm' (weight of Arm, ForeArm, Hand).
hem(key) -> the front hem height; castshirt.HEMC the measured hem line round the body (blender/data/cast_hem.json: z = a + b cos t + c sin t + d cos 2t + e sin 2t, t = atan2(x, -y))."""
import os, json
R = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..')); HEMC = json.load(open(os.path.join(R, 'blender/data/cast_hem.json')))
HEM = dict(hayden=.362, tdavid=.352, tgene=.385, tlee=.312)      # black polo over black jeans: no line to measure, the height is set by eye
OWN = dict(tgaz=(.86, .16, .12), ttama=(.475, .055, .04))       # shirts that came out coloured: hue centre (turned half round), outer and inner width
DARKHAIR = {'trangi', 'tpriya'}                                  # long black hair lies on the shirt and is as grey as the cloth
def hem(key): return HEM[key] if key in HEM else HEMC[key][0] + HEMC[key][1] + HEMC[key][3]
def mask(nt, col, key, skin=None, cloth=None):
    """cloth=1.: the shirt already has its colour (rebuilt figures in s4/look/chars), so everything above the hem that is not skin or head is shirt; needs a real skin mask"""
    N, K = nt.nodes, nt.links
    def new(t, **kw):
        n = N.new('ShaderNode' + t)
        for k, v in kw.items(): setattr(n, k, v)
        return n
    def put(s, v): K.new(v, s) if hasattr(v, 'is_output') else setattr(s, 'default_value', v)
    def M(op, a, b=0., clamp=False): n = new('Math', operation=op, use_clamp=clamp); put(n.inputs[0], a); put(n.inputs[1], b); return n.outputs[0]
    def ramp(v, a, b):
        n = new('MapRange', interpolation_type='SMOOTHSTEP'); put(n.inputs['Value'], v); n.inputs['From Min'].default_value = min(a, b); n.inputs['From Max'].default_value = max(a, b); n.inputs['To Min'].default_value = float(a > b); n.inputs['To Max'].default_value = float(a < b); return n.outputs['Result']
    at = lambda n, s: new('Attribute', attribute_name=n).outputs[s]; inv = lambda x: M('SUBTRACT', 1., x, True)
    g = new('Gamma'); put(g.inputs[0], col); g.inputs[1].default_value = 1 / 2.2; h = new('SeparateColor', mode='HSV'); put(h.inputs[0], g.outputs[0]); hu, sa, va = h.outputs[0], h.outputs[1], h.outputs[2]; turn = M('FRACT', M('ADD', hu, .5))
    if skin is None: skin = M('MULTIPLY', M('MULTIPLY', ramp(M('ABSOLUTE', M('SUBTRACT', turn, .56)), .085, .05), ramp(sa, .16, .27)), ramp(va, .20, .36), True)
    s = new('SeparateXYZ'); put(s.inputs[0], at('rest', 'Vector')); X, Y, Z = s.outputs
    if key in HEMC:
        a, b, c, d, e = HEMC[key]; t = M('ARCTAN2', X, M('MULTIPLY', Y, -1.)); t2 = M('MULTIPLY', t, 2.)
        line = M('ADD', M('ADD', a, M('MULTIPLY', M('COSINE', t), b)), M('ADD', M('MULTIPLY', M('SINE', t), c), M('ADD', M('MULTIPLY', M('COSINE', t2), d), M('MULTIPLY', M('SINE', t2), e))))
    else: line = HEM[key]
    out = M('MULTIPLY', M('MULTIPLY', ramp(M('SUBTRACT', Z, line), -.0065, -.0035), ramp(at('whead', 'Fac'), .55, .35)), inv(skin))
    if cloth is not None: return M('MULTIPLY', out, cloth, True)
    if key in OWN: c, o, i = OWN[key]; cloth = M('MAXIMUM', ramp(at('warm', 'Fac'), .55, .45), M('MULTIPLY', ramp(sa, .30, .45), ramp(M('ABSOLUTE', M('SUBTRACT', turn, c)), o, i)))
    else: cloth = ramp(sa, .34, .22)
    if key in DARKHAIR: cloth = M('MULTIPLY', cloth, M('MAXIMUM', ramp(va, .26, .33), ramp(Z, .56, .54)))
    return M('MULTIPLY', out, cloth, True)
