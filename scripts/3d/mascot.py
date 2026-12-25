"""3D model of the Tech Pulse Daily mascot, built to match the photo cut-outs in src/assets/mascot/.

A person in an open charcoal zip hoodie (hood bunched behind the neck), black neck gaiter and black tee
with the glowing "AI" chip print, wearing a cardboard box as a monitor: off-white painted front with a
deep black hole and two pencil-drawn dials, raw kraft sides and top.

Flat artwork comes from scripts/3d/textures/{front,tee}.png (drawn in front.html / tee.html, captured
with a browser at 1:1). Everything else is modelled here.

Run headless (tested on Blender 5.3):
  blender -b -P scripts/3d/mascot.py -- --out DIR [--pose idle|wave|shrug] [--frame N] [--size 512]
                                        [--samples 64] [--cam front|three]

Poses (all seamless loops at 24 fps):
  idle   6 s  curious head turn and tilt, breathing             -> hero
  wave   4 s  right forearm raised, double wave, then rest      -> about section
  shrug  4 s  palms up, shoulders lift, box tilts, then settle  -> empty states

With --frame it renders one still to DIR/still.png. Without it, it renders the loop as RGBA PNGs
DIR/f_0001.png ... Then encode with ffmpeg (NAME = the pose):
  ffmpeg -framerate 24 -i DIR/f_%04d.png -c:v libvpx-vp9 -pix_fmt yuva420p -b:v 0 -crf 32 -auto-alt-ref 0 NAME-loop.webm
  ffmpeg -framerate 24 -i DIR/f_%04d.png -vf scale=400:400:flags=lanczos -c:v libvpx-vp9 -pix_fmt yuva420p -b:v 0 -crf 38 -auto-alt-ref 0 NAME-loop-400.webm   (the one the site plays)
  ffmpeg -framerate 24 -i DIR/f_%04d.png -c:v hevc_videotoolbox -alpha_quality 0.75 -b:v 900k -tag:v hvc1 -pix_fmt bgra NAME-loop.mov
  ffmpeg -i DIR/f_0001.png -vf scale=400:400 -compression_level 9 NAME-poster.png
Output goes in src/assets/mascot3d/.
"""
import math
import os
import sys

import bmesh
import bpy
from mathutils import Matrix, Vector

# ------------------------------------------------------------------ args
argv = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []


def arg(name, default=None):
    return argv[argv.index(name) + 1] if name in argv else default


HERE = os.path.dirname(os.path.abspath(sys.argv[sys.argv.index('-P') + 1])) if '-P' in sys.argv else os.getcwd()
TEX = os.path.join(HERE, 'textures')
OUT = arg('--out', '/tmp/mascot3d')
FRAME = arg('--frame')
SIZE = int(arg('--size', '640'))
SAMPLES = int(arg('--samples', '64'))
CAM = arg('--cam', 'front')
POSE = arg('--pose', 'idle')          # idle | wave | shrug
FPS = 24
LOOP = {'idle': 144, 'wave': 96, 'shrug': 96}[POSE]

bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
col = scene.collection
R = math.radians


# ------------------------------------------------------------------ helpers
def link(obj, parent=None):
    col.objects.link(obj)
    if parent:
        obj.parent = parent
    return obj


def mesh_obj(name, bm, parent=None, smooth=True):
    me = bpy.data.meshes.new(name)
    bm.to_mesh(me)
    bm.free()
    if smooth:
        for p in me.polygons:
            p.use_smooth = True
    return link(bpy.data.objects.new(name, me), parent)


def new_mat(name):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    nt = m.node_tree
    return m, nt, nt.nodes['Principled BSDF']


def node(nt, kind, x=0, y=0, **props):
    n = nt.nodes.new(kind)
    n.location = (x, y)
    for k, v in props.items():
        setattr(n, k, v)
    return n


def noise_mix(nt, bsdf, c1, c2, scale, detail=4.0, rough=0.6, socket='Base Color', coords=None):
    nz = node(nt, 'ShaderNodeTexNoise', -700, 200)
    nz.inputs['Scale'].default_value = scale
    nz.inputs['Detail'].default_value = detail
    nz.inputs['Roughness'].default_value = rough
    if coords:
        nt.links.new(coords, nz.inputs['Vector'])
    ramp = node(nt, 'ShaderNodeValToRGB', -450, 200)
    ramp.color_ramp.elements[0].position = 0.35
    ramp.color_ramp.elements[0].color = c1
    ramp.color_ramp.elements[1].position = 0.65
    ramp.color_ramp.elements[1].color = c2
    nt.links.new(nz.outputs['Fac'], ramp.inputs['Fac'])
    nt.links.new(ramp.outputs['Color'], bsdf.inputs[socket])
    return nz


def bump(nt, bsdf, height_socket, strength, distance=0.002):
    b = node(nt, 'ShaderNodeBump', -200, -300)
    b.inputs['Strength'].default_value = strength
    b.inputs['Distance'].default_value = distance
    nt.links.new(height_socket, b.inputs['Height'])
    nt.links.new(b.outputs['Normal'], bsdf.inputs['Normal'])
    return b


def srgb(h):
    h = h.lstrip('#')
    c = [int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]
    return tuple(((v + 0.055) / 1.055) ** 2.4 if v > 0.04045 else v / 12.92 for v in c) + (1.0,)


# ------------------------------------------------------------------ materials
def mat_card_front():
    m, nt, b = new_mat('cardFront')
    img = node(nt, 'ShaderNodeTexImage', -600, 300)
    img.image = bpy.data.images.load(os.path.join(TEX, 'front.png'))
    nt.links.new(img.outputs['Color'], b.inputs['Base Color'])
    b.inputs['Roughness'].default_value = 0.82
    b.inputs['Specular IOR Level'].default_value = 0.35
    nz = node(nt, 'ShaderNodeTexNoise', -600, -300)
    nz.inputs['Scale'].default_value = 900
    nz.inputs['Detail'].default_value = 6
    bump(nt, b, nz.outputs['Fac'], 0.06)
    return m


def mat_kraft(name, c1, c2, dark=1.0):
    m, nt, b = new_mat(name)
    tc = node(nt, 'ShaderNodeTexCoord', -1100, 0)
    nz = noise_mix(nt, b, tuple(v * dark for v in srgb(c1)[:3]) + (1,), tuple(v * dark for v in srgb(c2)[:3]) + (1,),
                   45, 5, 0.55, coords=tc.outputs['Object'])
    b.inputs['Roughness'].default_value = 0.78
    b.inputs['Specular IOR Level'].default_value = 0.3
    wave = node(nt, 'ShaderNodeTexWave', -700, -300)  # faint corrugation ribs
    wave.inputs['Scale'].default_value = 60
    wave.inputs['Distortion'].default_value = 0.6
    nt.links.new(tc.outputs['Object'], wave.inputs['Vector'])
    mixh = node(nt, 'ShaderNodeMath', -450, -300, operation='MULTIPLY_ADD')
    mixh.inputs[1].default_value = 0.25
    nt.links.new(wave.outputs['Fac'], mixh.inputs[0])
    nt.links.new(nz.outputs['Fac'], mixh.inputs[2])
    bump(nt, b, mixh.outputs['Value'], 0.08)
    return m


def mat_flat(name, hexcol, rough=0.9, sheen=0.0):
    m, nt, b = new_mat(name)
    b.inputs['Base Color'].default_value = srgb(hexcol)
    b.inputs['Roughness'].default_value = rough
    b.inputs['Sheen Weight'].default_value = sheen
    return m


def mat_fabric(name, c1, c2, sheen=0.6, scale=380, bump_s=0.25, folds=0.0):
    m, nt, b = new_mat(name)
    tc = node(nt, 'ShaderNodeTexCoord', -1100, 0)
    nz = noise_mix(nt, b, srgb(c1), srgb(c2), scale, 8, 0.7, coords=tc.outputs['Object'])
    b.inputs['Roughness'].default_value = 0.92
    b.inputs['Sheen Weight'].default_value = sheen
    b.inputs['Sheen Roughness'].default_value = 0.4
    b.inputs['Specular IOR Level'].default_value = 0.25
    knit = node(nt, 'ShaderNodeTexNoise', -700, -350)
    knit.inputs['Scale'].default_value = 1800
    knit.inputs['Detail'].default_value = 2
    nt.links.new(tc.outputs['Object'], knit.inputs['Vector'])
    h = knit.outputs['Fac']
    if folds:
        wv = node(nt, 'ShaderNodeTexWave', -700, -600)
        wv.wave_type = 'BANDS'
        wv.bands_direction = 'Z'
        wv.inputs['Scale'].default_value = folds
        wv.inputs['Distortion'].default_value = 4
        wv.inputs['Detail'].default_value = 3
        nt.links.new(tc.outputs['Object'], wv.inputs['Vector'])
        add = node(nt, 'ShaderNodeMath', -450, -450, operation='MULTIPLY_ADD')
        add.inputs[1].default_value = 3.0
        nt.links.new(wv.outputs['Fac'], add.inputs[0])
        nt.links.new(knit.outputs['Fac'], add.inputs[2])
        h = add.outputs['Value']
    bump(nt, b, h, bump_s, 0.003)
    return m


def mat_print():
    m, nt, b = new_mat('teePrint')
    img = node(nt, 'ShaderNodeTexImage', -700, 200)
    img.image = bpy.data.images.load(os.path.join(TEX, 'tee.png'))
    img.extension = 'CLIP'
    nt.links.new(img.outputs['Color'], b.inputs['Base Color'])
    nt.links.new(img.outputs['Color'], b.inputs['Emission Color'])
    nt.links.new(img.outputs['Alpha'], b.inputs['Alpha'])
    b.inputs['Emission Strength'].default_value = 1.6
    b.inputs['Roughness'].default_value = 0.85
    return m, b


def mat_zip():
    m, nt, b = new_mat('zip')
    b.inputs['Base Color'].default_value = srgb('#b4b6ba')
    b.inputs['Metallic'].default_value = 0.85
    b.inputs['Roughness'].default_value = 0.35
    tc = node(nt, 'ShaderNodeTexCoord', -900, 0)
    wv = node(nt, 'ShaderNodeTexWave', -600, -200)
    wv.bands_direction = 'Z'
    wv.inputs['Scale'].default_value = 260
    nt.links.new(tc.outputs['Object'], wv.inputs['Vector'])
    bump(nt, b, wv.outputs['Fac'], 0.6)
    return m


M = {
    'front': mat_card_front(),
    'kraft': mat_kraft('kraft', '#b8915f', '#cfae82'),
    'kraftTop': mat_kraft('kraftTop', '#c9a77a', '#d9bf98'),
    'inner': mat_kraft('inner', '#2a2219', '#3a2f22', 0.6),
    'edge': mat_flat('cardEdge', '#d8cbb3', 0.9),
    'hoodie': mat_fabric('hoodie', '#28292c', '#3b3c40', sheen=0.35, scale=420, bump_s=0.45),
    'tee': mat_fabric('tee', '#111213', '#1a1b1d', sheen=0.35, scale=500, bump_s=0.15),
    'gaiter': mat_fabric('gaiter', '#0c0c0d', '#161618', sheen=0.5, scale=600, bump_s=0.6, folds=14),
    'zip': mat_zip(),
}
M['print'], PRINT_BSDF = mat_print()


def mat_skin():
    m, nt, b = new_mat('skin')
    tc = node(nt, 'ShaderNodeTexCoord', -1100, 0)
    noise_mix(nt, b, srgb('#5e3520'), srgb('#784530'), 260, 4, 0.5, coords=tc.outputs['Object'])
    b.inputs['Roughness'].default_value = 0.55
    b.inputs['Subsurface Weight'].default_value = 0.15
    b.inputs['Subsurface Radius'].default_value = (1.0, 0.45, 0.28)
    b.inputs['Subsurface Scale'].default_value = 0.008
    b.inputs['Specular IOR Level'].default_value = 0.4
    pores = node(nt, 'ShaderNodeTexNoise', -700, -350)
    pores.inputs['Scale'].default_value = 2500
    nt.links.new(tc.outputs['Object'], pores.inputs['Vector'])
    bump(nt, b, pores.outputs['Fac'], 0.08, 0.001)
    return m


M['skin'] = mat_skin()

# ------------------------------------------------------------------ rig
body = link(bpy.data.objects.new('body', None))           # breathing pivot near the waist
body.location = (0, 0, -0.45)
head = link(bpy.data.objects.new('head', None))           # head pivot at the top of the neck
head.location = (0, 0.0, 0.18)

# ------------------------------------------------------------------ torso (black tee) as a lofted superellipse
SE = 2.6  # superellipse exponent: flatter chest and back than an ellipse


def se_point(a, b, t, y0=0.0):
    c, s = math.cos(t), math.sin(t)
    x = a * math.copysign(abs(c) ** (2 / SE), c)
    y = b * math.copysign(abs(s) ** (2 / SE), s) + y0
    return x, y


# (z, half width, half depth, depth offset): waist -> chest -> shoulders -> neck base
TORSO = [(-0.62, 0.170, 0.110, 0.0), (-0.40, 0.178, 0.115, 0.0), (-0.22, 0.190, 0.122, -0.004),
         (-0.10, 0.200, 0.124, -0.006), (-0.04, 0.204, 0.120, -0.004), (0.00, 0.194, 0.112, -0.002),
         (0.03, 0.165, 0.100, 0.0), (0.055, 0.120, 0.086, 0.004), (0.075, 0.082, 0.072, 0.006),
         (0.09, 0.066, 0.064, 0.008)]


def interp_rings(rings, step=0.02):
    out = []
    for (z0, a0, b0, o0), (z1, a1, b1, o1) in zip(rings, rings[1:]):
        n = max(1, round((z1 - z0) / step))
        for i in range(n):
            f = i / n
            f = f * f * (3 - 2 * f) * 0.5 + f * 0.5  # soften transitions
            out.append((z0 + (z1 - z0) * i / n, a0 + (a1 - a0) * f, b0 + (b1 - b0) * f, o0 + (o1 - o0) * f))
    out.append(rings[-1])
    return out


def loft(name, rings, n=96, t0=None, t1=None, cap=False, parent=None, inflate=0.0):
    """Loft rings into a mesh. With t0/t1 it is an open arc per ring (front opening of a jacket)."""
    bm = bmesh.new()
    rows = []
    for z, a, b, o in rings:
        a, b = a + inflate, b + inflate
        if t0 is None:
            ts = [2 * math.pi * i / n for i in range(n)]
        else:
            lo, hi = t0(z, a), t1(z, a)
            ts = [lo + (hi - lo) * i / (n - 1) for i in range(n)]
        rows.append([bm.verts.new((*se_point(a, b, t, o), z)) for t in ts])
    closed = t0 is None
    for r0, r1 in zip(rows, rows[1:]):
        for i in range(len(r0) - (0 if closed else 1)):
            j = (i + 1) % len(r0)
            bm.faces.new((r0[i], r0[j], r1[j], r1[i]))
    if cap:
        top = rows[-1]
        c = bm.verts.new((0, sum(v.co.y for v in top) / len(top), top[0].co.z + 0.01))
        for i in range(len(top)):
            bm.faces.new((top[i], top[(i + 1) % len(top)], c))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    coords = [[tuple(v.co) for v in row] for row in rows]
    return mesh_obj(name, bm, parent), coords


torso_rings = interp_rings(TORSO)
torso, _ = loft('torso', torso_rings, cap=True, parent=body)
torso.location = (0, 0, 0.45)
torso.data.materials.append(M['tee'])
sub = torso.modifiers.new('sub', 'SUBSURF'); sub.levels = 1; sub.render_levels = 2

# tee collar rib
bpy.ops.mesh.primitive_torus_add(major_radius=0.074, minor_radius=0.011, location=(0, -0.004, 0.066),
                                 rotation=(R(-24), 0, 0), major_segments=64, minor_segments=12)
collar = bpy.context.active_object
collar.scale = (1.08, 1.0, 1.0)
collar.data.materials.append(M['tee'])
collar.parent = body; collar.location.z += 0.45
for p in collar.data.polygons:
    p.use_smooth = True

# ------------------------------------------------------------------ open hoodie
HOODIE_RINGS = [r for r in torso_rings if r[0] <= 0.078]


def open_half(z):
    """Half width of the front opening (the tee shows between the zips)."""
    if z <= -0.10:
        return 0.120
    if z >= 0.075:
        return 0.105
    f = (z + 0.10) / 0.175
    return 0.120 + (0.105 - 0.120) * f * f


def t_edge(z, a):
    w = min(open_half(z), a * 0.98)
    return -math.acos((w / a) ** (SE / 2))


hoodie, hrows = loft('hoodie', HOODIE_RINGS, n=120, t0=t_edge, t1=lambda z, a: math.pi - t_edge(z, a),
                     parent=body, inflate=0.016)
hoodie.location = (0, 0, 0.45)
hoodie.data.materials.append(M['hoodie'])
so = hoodie.modifiers.new('thick', 'SOLIDIFY'); so.thickness = 0.008; so.offset = 1.0
tx = bpy.data.textures.new('folds', 'CLOUDS'); tx.noise_scale = 0.09
dp = hoodie.modifiers.new('folds', 'DISPLACE'); dp.texture = tx; dp.strength = 0.006; dp.mid_level = 0.5
sub = hoodie.modifiers.new('sub', 'SUBSURF'); sub.levels = 1; sub.render_levels = 2


def tube(name, pts, radius, mat, parent=None, radii=None, res=12, caps=True):
    cu = bpy.data.curves.new(name, 'CURVE')
    cu.dimensions = '3D'
    cu.bevel_depth = radius
    cu.bevel_resolution = res // 2
    cu.use_fill_caps = caps
    sp = cu.splines.new('POLY')
    sp.points.add(len(pts) - 1)
    for i, p in enumerate(pts):
        sp.points[i].co = (*p, 1)
        if radii:
            sp.points[i].radius = radii[i]
    o = link(bpy.data.objects.new(name, cu), parent)
    o.data.materials.append(mat)
    return o


# zips and placket along both front edges
for side, row_i in (('R', 0), ('L', -1)):
    edge = [r[row_i] for r in hrows]
    zpts = []
    for (x, y, z), (rz, ra, rb, ro) in zip(edge, HOODIE_RINGS):
        xz = x - math.copysign(0.011, x)
        yf = -rb * max(0.0, 1 - (abs(xz) / ra) ** SE) ** (1 / SE) + ro
        zpts.append((xz, yf - 0.009, z + 0.45))
    tube('zip' + side, zpts, 0.0035, M['zip'], parent=body)

# hood: thick rolled collar around the back of the neck, plus the bunched hood behind
hood_pts, hood_r = [], []
for i in range(25):
    t = -0.35 + (math.pi + 0.7) * i / 24       # from the right side, around the back, to the left side
    x, y = se_point(0.112, 0.094, t, 0.012)
    z = 0.048 + 0.016 * math.sin(t) ** 2 * (1 if math.sin(t) > 0 else 0.1)
    hood_pts.append((x, y, z + 0.45))
    hood_r.append(0.35 + 0.65 * max(0.0, math.sin(t)))
hood = tube('hoodRoll', hood_pts, 0.034, M['hoodie'], parent=body, radii=hood_r, res=16)
bpy.ops.mesh.primitive_uv_sphere_add(radius=1, location=(0, 0.125, 0.02 + 0.45), segments=48, ring_count=24)
bunch = bpy.context.active_object
bunch.scale = (0.14, 0.065, 0.085)
bunch.parent = body
bunch.data.materials.append(M['hoodie'])
for p in bunch.data.polygons:
    p.use_smooth = True
dp = bunch.modifiers.new('folds', 'DISPLACE'); dp.texture = tx; dp.strength = 0.02

# ------------------------------------------------------------------ hands
def hand_basis(origin, fingers, palm_normal, thumb_hint):
    """Matrix for a hand whose wrist is at origin, fingers along +Z, palm facing local -Y.
    Returns the matrix and +1/-1: -1 means the hand is mirrored so the thumb ends up on thumb_hint's side."""
    z = Vector(fingers).normalized()
    n = Vector(palm_normal)
    n = (n - z * n.dot(z)).normalized()
    y = -n
    x = y.cross(z)
    mirror = 1 if x.dot(Vector(thumb_hint)) >= 0 else -1
    rot = Matrix((x, y, z)).transposed().to_4x4()
    return Matrix.Translation(Vector(origin)) @ rot, mirror


def ball(name, loc, scale, mat, parent):
    bpy.ops.mesh.primitive_uv_sphere_add(radius=1, segments=32, ring_count=16)
    o = bpy.context.active_object
    o.name = name
    o.parent = parent
    o.location, o.scale = loc, scale
    o.data.materials.append(mat)
    for p in o.data.polygons:
        p.use_smooth = True
    return o


FINGERS = [  # name, base x, base z, segment lengths, radius, spread (deg)
    ('index', 0.026, 0.094, (0.042, 0.025, 0.020), 0.0080, 7),
    ('middle', 0.008, 0.098, (0.046, 0.028, 0.021), 0.0083, 1),
    ('ring', -0.010, 0.095, (0.043, 0.026, 0.020), 0.0078, -6),
    ('pinky', -0.027, 0.088, (0.033, 0.020, 0.017), 0.0068, -13),
]


def make_hand(name, parent, basis, mirror, curl=7):
    """An open hand: wrist, palm, thenar pads, jointed fingers and thumb. Built in the hand's own frame."""
    e = link(bpy.data.objects.new(name, None), parent)
    e.matrix_basis = basis
    mx = lambda v: (v[0] * mirror, v[1], v[2])
    tube(name + 'Wrist', [(0, 0, -0.06), (0, 0, 0.015)], 0.026, M['skin'], parent=e, radii=[1.0, 0.95], res=16)
    bpy.ops.mesh.primitive_cube_add(size=2)
    palm = bpy.context.active_object
    palm.name = name + 'Palm'
    palm.parent = e
    palm.location, palm.scale = (0, 0.002, 0.050), (0.041, 0.0135, 0.049)
    palm.data.materials.append(M['skin'])
    bv = palm.modifiers.new('round', 'BEVEL'); bv.width = 0.35; bv.segments = 3; bv.affect = 'EDGES'
    palm.modifiers.new('sub', 'SUBSURF').render_levels = 2
    for p in palm.data.polygons:
        p.use_smooth = True
    ball(name + 'Thenar', mx((0.025, -0.006, 0.030)), (0.021, 0.013, 0.030), M['skin'], e)
    ball(name + 'Hypo', mx((-0.029, -0.004, 0.036)), (0.014, 0.011, 0.030), M['skin'], e)
    c = math.radians(curl)
    for fname, bx, bz, lens, r, spread in FINGERS:
        th = math.radians(spread)
        p = Vector(mx((bx, 0.0, bz - 0.010)))
        pts, phi = [tuple(p)], 0.0
        for k, L in enumerate(lens):
            phi += c * (0.6 if k == 0 else 1.0)
            d = Vector(mx((math.sin(th) * math.cos(phi), -math.sin(phi), math.cos(th) * math.cos(phi))))
            p = p + d * (L + (0.010 if k == 0 else 0))
            pts.append(tuple(p))
        tube(name + fname, pts, r, M['skin'], parent=e, radii=[1.05, 1.0, 0.93, 0.85], res=12)
        ball(name + fname + 'Tip', pts[-1], (r * 0.85,) * 3, M['skin'], e)
    thumb = [mx(v) for v in ((0.030, -0.008, 0.018), (0.050, -0.016, 0.040), (0.066, -0.022 - c * 0.02, 0.062),
                             (0.076, -0.026 - c * 0.04, 0.080))]
    tube(name + 'Thumb', thumb, 0.0102, M['skin'], parent=e, radii=[1.1, 1.0, 0.94, 0.85], res=12)
    ball(name + 'ThumbTip', thumb[-1], (0.0087,) * 3, M['skin'], e)
    return e


# ------------------------------------------------------------------ arms (per pose)
def sleeve(name, pts, radii, parent=body, lift=0.45):
    return tube(name, [(x, y, z + lift) for x, y, z in pts], 0.066, M['hoodie'], parent=parent, radii=radii, res=20)


def arm_down(sx):
    return [(sx * 0.170, 0.002, -0.012), (sx * 0.212, -0.002, -0.045), (sx * 0.232, -0.008, -0.14),
            (sx * 0.237, -0.012, -0.29), (sx * 0.237, -0.014, -0.50)]


ARM_DOWN_R = [0.9, 1.06, 1.0, 0.95, 0.92]
fuse_parts, elbow = [], None
if POSE == 'idle':
    for sx in (-1, 1):
        fuse_parts.append(sleeve('sleeve' + ('L' if sx < 0 else 'R'), arm_down(sx), ARM_DOWN_R))
elif POSE == 'shrug':
    # upper arms hang, forearms come forward and out, palms up (as in the shrug_open photo)
    for sx in (-1, 1):
        wrist = (sx * 0.262, -0.235, -0.150)
        pts = [(sx * 0.170, 0.002, -0.012), (sx * 0.212, -0.002, -0.045), (sx * 0.228, -0.020, -0.15),
               (sx * 0.232, -0.055, -0.245), (sx * 0.246, -0.150, -0.205), wrist]
        fuse_parts.append(sleeve('sleeve' + ('L' if sx < 0 else 'R'), pts, [0.9, 1.06, 1.0, 0.95, 0.85, 0.76]))
        f = Vector((sx * 0.62, -0.62, 0.30)).normalized()
        basis, mir = hand_basis(Vector(wrist) + Vector((0, 0, 0.45)) + f * 0.012, f, (0, -0.45, 0.9), (0, -1, 0))
        make_hand('hand' + ('L' if sx < 0 else 'R'), body, basis, mir, curl=11)
elif POSE == 'wave':
    # left arm hangs; right arm (image left) has the elbow forward and the forearm up, palm to the camera
    fuse_parts.append(sleeve('sleeveR', arm_down(1), ARM_DOWN_R))
    E = (-0.325, -0.240, -0.070)
    fuse_parts.append(sleeve('sleeveL', [(-0.170, 0.002, -0.012), (-0.218, -0.02, -0.045), (-0.275, -0.12, -0.075), E],
                             [0.9, 1.06, 1.0, 0.96]))
    elbow = link(bpy.data.objects.new('elbow', None), body)
    elbow.location = (E[0], E[1], E[2] + 0.45)
    elbow.rotation_mode = 'XYZ'
    tube('forearm', [(0, 0, 0), (0, -0.004, 0.10), (0, -0.008, 0.20)], 0.066, M['hoodie'], parent=elbow,
         radii=[0.95, 0.86, 0.76], res=20)
    ball('elbowCap', (0, 0, 0), (0.061,) * 3, M['hoodie'], elbow)
    basis, mir = hand_basis((0, -0.010, 0.212), (0, 0, 1), (0, -1, 0), (1, 0, 0))
    make_hand('handR', elbow, basis, mir, curl=5)

# ------------------------------------------------------------------ neck gaiter and the head inside the box
bm = bmesh.new()
rows = []
for i in range(14):
    z = 0.02 + i * 0.022
    r = 0.062 + 0.004 * math.sin(i * 2.3) + (0.006 if i < 3 else 0)
    rows.append([bm.verts.new((r * math.cos(2 * math.pi * k / 40), r * 0.95 * math.sin(2 * math.pi * k / 40) + 0.006, z))
                 for k in range(40)])
for r0, r1 in zip(rows, rows[1:]):
    for k in range(40):
        bm.faces.new((r0[k], r0[(k + 1) % 40], r1[(k + 1) % 40], r1[k]))
neck_low = mesh_obj('gaiterLow', bm, body)
neck_low.location.z += 0.45
neck_low.data.materials.append(M['gaiter'])
neck_low.modifiers.new('sub', 'SUBSURF').render_levels = 2

bpy.ops.mesh.primitive_cylinder_add(radius=0.064, depth=0.16, location=(0, 0.006, 0.24), vertices=40)
neck_up = bpy.context.active_object
neck_up.data.materials.append(M['gaiter'])
for p in neck_up.data.polygons:
    p.use_smooth = True
neck_up.parent = head; neck_up.matrix_parent_inverse = head.matrix_world.inverted()
bpy.ops.mesh.primitive_uv_sphere_add(radius=0.105, location=(0, 0.01, 0.37), segments=40, ring_count=20)
skull = bpy.context.active_object
skull.scale = (0.85, 1.0, 1.1)
skull.data.materials.append(M['gaiter'])
skull.parent = head; skull.matrix_parent_inverse = head.matrix_world.inverted()

# ------------------------------------------------------------------ the box
W, H, D = 0.40, 0.37, 0.34
BX, BY, BZ = 0.0, -0.02, 0.145 + H / 2         # box centre; its bottom sits at z = 0.145
HL, HR, HB, HT = 0.120, 0.114, 0.18, 0.20      # hole insets as fractions of W (sides) and H (bottom/top)

bm = bmesh.new()
uv = bm.loops.layers.uv.new('UVMap')
x0, x1 = BX - W / 2, BX + W / 2
z0, z1 = BZ - H / 2, BZ + H / 2
yf, yb = BY - D / 2, BY + D / 2
ix0, ix1 = x0 + HL * W, x1 - HR * W
iz0, iz1 = z0 + HB * H, z1 - HT * H


def quad(pts, mat_index, uvs=None):
    f = bm.faces.new([bm.verts.new(p) for p in pts])
    f.material_index = mat_index
    for loop, p in zip(f.loops, pts):
        loop[uv].uv = uvs(p) if uvs else (0, 0)
    return f


front_uv = lambda p: ((p[0] - x0) / W, (p[2] - z0) / H)
O = [(x0, yf, z0), (x1, yf, z0), (x1, yf, z1), (x0, yf, z1)]
I = [(ix0, yf, iz0), (ix1, yf, iz0), (ix1, yf, iz1), (ix0, yf, iz1)]
for k in range(4):  # front frame around the hole: material 0 (painted card)
    quad([O[k], O[(k + 1) % 4], I[(k + 1) % 4], I[k]], 0, front_uv)
quad([(x1, yf, z0), (x1, yb, z0), (x1, yb, z1), (x1, yf, z1)], 1)      # right side
quad([(x0, yb, z0), (x0, yf, z0), (x0, yf, z1), (x0, yb, z1)], 1)      # left side
quad([(x0, yf, z1), (x1, yf, z1), (x1, yb, z1), (x0, yb, z1)], 2)      # top (paler kraft)
quad([(x1, yb, z0), (x0, yb, z0), (x0, yb, z1), (x1, yb, z1)], 1)      # back
quad([(x0, yb, z0), (x1, yb, z0), (x1, yf, z0), (x0, yf, z0)], 1)      # bottom
bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-6)
bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
box = mesh_obj('box', bm, head, smooth=False)
box.matrix_parent_inverse = head.matrix_world.inverted()
for m in (M['front'], M['kraft'], M['kraftTop'], M['inner'], M['inner'], M['inner'], M['edge'], M['edge'], M['edge']):
    box.data.materials.append(m)
so = box.modifiers.new('card', 'SOLIDIFY')
so.thickness = 0.005; so.offset = -1.0
so.material_offset = 3; so.material_offset_rim = 6
bv = box.modifiers.new('bevel', 'BEVEL'); bv.width = 0.0025; bv.segments = 2; bv.limit_method = 'ANGLE'
# slight irregularity so the box does not look CG-perfect
tx2 = bpy.data.textures.new('dents', 'CLOUDS'); tx2.noise_scale = 0.25
dp = box.modifiers.new('dents', 'DISPLACE'); dp.texture = tx2; dp.strength = 0.0025

# a dark backing deep inside the hole so the opening reads as a black void
bpy.ops.mesh.primitive_plane_add(size=1, location=(BX, yf + 0.07, BZ + 0.01), rotation=(R(90), 0, 0))
void = bpy.context.active_object
void.scale = (W * 0.95, H * 0.95, 1)
void.data.materials.append(mat_flat('void', '#010101', 1.0))
for hidden in (skull, neck_up):
    hidden.hide_render = True
void.parent = head; void.matrix_parent_inverse = head.matrix_world.inverted()

# ------------------------------------------------------------------ chest print, shrink-wrapped onto the tee
PW, PH, PZ = 0.28, 0.20, -0.078
bpy.ops.mesh.primitive_grid_add(x_subdivisions=56, y_subdivisions=40, size=1, location=(0, -0.30, PZ), rotation=(R(90), 0, 0))
decal = bpy.context.active_object
decal.scale = (PW, PH, 1)
bpy.ops.object.transform_apply(scale=True, rotation=True)
decal.data.materials.append(M['print'])
sw = decal.modifiers.new('wrap', 'SHRINKWRAP')
sw.target = torso; sw.wrap_method = 'PROJECT'; sw.use_project_y = True
sw.use_negative_direction = True; sw.use_positive_direction = True; sw.offset = 0.0012
decal.parent = body; decal.matrix_parent_inverse = body.matrix_world.inverted()
for p in decal.data.polygons:
    p.use_smooth = True

# ------------------------------------------------------------------ merge the hoodie into one garment
# Torso shell, sleeves, hood roll and hood are separate shapes above. Fusing them with a voxel remesh and
# smoothing removes the hard CG seams where they meet, so it reads as one piece of soft fabric.
def fuse(name, objs, voxel=0.0035, smooth_iter=14):
    dg = bpy.context.evaluated_depsgraph_get()
    bm = bmesh.new()
    for o in objs:
        ev = o.evaluated_get(dg)
        me = ev.to_mesh()
        me.transform(o.matrix_world)
        bm.from_mesh(me)
        ev.to_mesh_clear()
    out = mesh_obj(name, bm)
    rm = out.modifiers.new('remesh', 'REMESH'); rm.mode = 'VOXEL'; rm.voxel_size = voxel
    sm = out.modifiers.new('smooth', 'SMOOTH'); sm.factor = 0.8; sm.iterations = smooth_iter
    for o in objs:
        bpy.data.objects.remove(o, do_unlink=True)
    out.parent = body
    out.matrix_parent_inverse = body.matrix_world.inverted()
    return out


garment = fuse('hoodieAll', [hoodie, hood, bunch] + fuse_parts)
garment.data.materials.append(M['hoodie'])
dp = garment.modifiers.new('folds', 'DISPLACE'); dp.texture = tx; dp.strength = 0.0025

for p in garment.data.polygons:
    p.use_smooth = True

# ------------------------------------------------------------------ camera and studio light
target = link(bpy.data.objects.new('target', None))
FRAMING = {  # target, lens, camera position (front)
    'idle': ((0, 0, 0.18), 165, (0, -3.3, 0.64)),
    'wave': ((-0.12, 0, 0.17), 134, (-0.10, -3.3, 0.62)),
    'shrug': ((0, 0, 0.12), 124, (0, -3.3, 0.60)),
}[POSE]
target.location = FRAMING[0]
cam_d = bpy.data.cameras.new('cam')
cam_d.lens = FRAMING[1]
cam = link(bpy.data.objects.new('cam', cam_d))
cam.location = FRAMING[2] if CAM == 'front' else (1.5, -2.9, FRAMING[2][2])
c = cam.constraints.new('TRACK_TO'); c.target = target; c.track_axis = 'TRACK_NEGATIVE_Z'; c.up_axis = 'UP_Y'
scene.camera = cam


def area(name, loc, energy, color=(1, 1, 1), size=1.0):
    d = bpy.data.lights.new(name, 'AREA')
    d.energy, d.color, d.size = energy, color, size
    o = link(bpy.data.objects.new(name, d))
    o.location = loc
    k = o.constraints.new('TRACK_TO'); k.target = target; k.track_axis = 'TRACK_NEGATIVE_Z'; k.up_axis = 'UP_Y'
    return o


area('key', (-1.3, -2.0, 1.3), 135, (1.0, 0.97, 0.92), 1.6)
area('fill', (1.7, -1.6, 0.5), 30, (0.95, 0.97, 1.0), 2.0)
area('rim', (0.9, 1.4, 0.9), 55, (0.80, 0.90, 0.80), 1.2)
area('rimL', (-1.0, 1.3, 0.6), 30, (1.0, 0.85, 0.70), 1.2)
world = bpy.data.worlds.new('w'); scene.world = world; world.use_nodes = True
bg = world.node_tree.nodes['Background']
bg.inputs['Color'].default_value = (0.5, 0.5, 0.5, 1); bg.inputs['Strength'].default_value = 0.12

# ------------------------------------------------------------------ idle animation (seamless loop)
scene.frame_start, scene.frame_end = 1, LOOP
scene.render.fps = FPS
head.rotation_mode = 'XYZ'
Q = LOOP // 4


def keys(obj, path, idx, pairs):
    pairs = list(pairs) + [(pairs[0][0] + LOOP, pairs[0][1])]  # closing key: the range is exactly one loop
    for f, v in pairs:
        cur = getattr(obj, path)
        cur[idx] = v
        obj.keyframe_insert(path, index=idx, frame=f)


if POSE == 'idle':
    # curious look: turn and tilt together, a small nod at double speed
    keys(head, 'rotation_euler', 2, [(1, 0), (1 + Q, R(9)), (1 + 2 * Q, 0), (1 + 3 * Q, R(-9))])
    keys(head, 'rotation_euler', 1, [(1 + Q // 3, 0), (1 + Q + Q // 3, R(-5)), (1 + 2 * Q + Q // 3, 0), (1 + 3 * Q + Q // 3, R(4))])
    keys(head, 'rotation_euler', 0, [(1, 0), (1 + Q // 2, R(-2)), (1 + Q, 0), (1 + Q + Q // 2, R(1.5)), (1 + 2 * Q, 0),
                                     (1 + 2 * Q + Q // 2, R(-2)), (1 + 3 * Q, 0), (1 + 3 * Q + Q // 2, R(1.5))])
    # breathing: two breaths per loop, the shoulders sway a touch against the head
    keys(body, 'scale', 2, [(1, 1.0), (1 + Q, 1.006), (1 + 2 * Q, 1.0), (1 + 3 * Q, 1.006)])
    keys(body, 'scale', 0, [(1, 1.0), (1 + Q, 1.008), (1 + 2 * Q, 1.0), (1 + 3 * Q, 1.008)])
    keys(body, 'rotation_euler', 2, [(1, 0), (1 + Q, R(-1.5)), (1 + 2 * Q, 0), (1 + 3 * Q, R(1.5))])
elif POSE == 'wave':
    # a friendly double wave from the elbow, then a calm rest; the box tilts toward the hand
    keys(elbow, 'rotation_euler', 1, [(1, 0), (7, R(12)), (13, R(-11)), (19, R(12)), (25, R(-11)), (31, R(7)), (38, 0)])
    keys(head, 'rotation_euler', 2, [(1, 0), (10, R(-7)), (42, R(-7)), (62, 0)])
    keys(head, 'rotation_euler', 1, [(1, 0), (10, R(-4)), (42, R(-4)), (62, 0)])
    keys(body, 'scale', 2, [(1, 1.0), (49, 1.006)])
elif POSE == 'shrug':
    # shoulders up, box tilts and sinks a little, hold, settle
    keys(body, 'location', 2, [(1, -0.45), (11, -0.45 + 0.016), (46, -0.45 + 0.016), (60, -0.45)])
    keys(head, 'location', 2, [(1, 0.18), (11, 0.172), (46, 0.172), (60, 0.18)])
    keys(head, 'rotation_euler', 1, [(1, 0), (12, R(7)), (46, R(7)), (62, 0)])
    keys(body, 'scale', 0, [(1, 1.0), (11, 1.01), (46, 1.01), (60, 1.0)])


def all_fcurves(obj):
    ad = obj.animation_data
    if not ad or not ad.action:
        return []
    act = ad.action
    if hasattr(act, 'fcurves'):
        return list(act.fcurves)
    from bpy_extras import anim_utils
    cb = anim_utils.action_get_channelbag_for_slot(act, ad.action_slot)
    return list(cb.fcurves) if cb else []


for o in (head, body, elbow):
    if o is None:
        continue
    for fc in all_fcurves(o):
        fc.modifiers.new('CYCLES')  # keys repeat every LOOP frames, so frame LOOP+1 == frame 1
        for kp in fc.keyframe_points:
            kp.interpolation = 'BEZIER'
            kp.handle_left_type = kp.handle_right_type = 'AUTO_CLAMPED'

# ------------------------------------------------------------------ render settings
r = scene.render
r.engine = 'CYCLES'
r.resolution_x = r.resolution_y = SIZE
r.film_transparent = True
r.image_settings.file_format = 'PNG'
r.image_settings.color_mode = 'RGBA'
scene.view_settings.view_transform = 'AgX'
scene.view_settings.look = 'AgX - Base Contrast' if 'AgX - Base Contrast' in [
    i.identifier for i in scene.view_settings.bl_rna.properties['look'].enum_items] else 'None'
cy = scene.cycles
cy.samples = SAMPLES
cy.use_denoising = True
cy.max_bounces = 6
try:
    prefs = bpy.context.preferences.addons['cycles'].preferences
    prefs.compute_device_type = 'METAL'
    prefs.get_devices()
    for d in prefs.devices:
        d.use = d.type == 'METAL'
    cy.device = 'GPU'
except Exception as e:  # CPU fallback
    print('GPU unavailable:', e)

os.makedirs(OUT, exist_ok=True)
if FRAME:
    scene.frame_set(int(FRAME))
    r.filepath = os.path.join(OUT, 'still.png')
    bpy.ops.render.render(write_still=True)
else:
    r.filepath = os.path.join(OUT, 'f_')
    bpy.ops.render.render(animation=True)
print('DONE')
