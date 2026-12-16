"""His clothes let fall on him. Each is a grid (u across, v down) whose pattern is known; kept as work/sim_<name>.npz: P (nv, nu, 3) at rest on him, P0 the pattern's start."""
import sys; sys.path.insert(0, __import__('os').path.dirname(__import__('os').path.abspath(__file__)))
from common import *; from torso import *
a = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []; ONLY = a[0].split(',') if a else ['trouser', 'sleeve', 'cape', 'skirt']
bpy.ops.wm.open_mainfile(filepath=os.path.join(WORK, 'body.blend')); sc = bpy.context.scene
body = bpy.data.objects['Body']; Bp = coords(body); Z = np.load(os.path.join(WORK, 'body.npz'), allow_pickle=True); BN = list(Z['names']); BW = Z['W']
for o in list(bpy.data.objects):
    if o is not body: bpy.data.objects.remove(o)
def collide(o, t=.004, friction=8):
    m = o.modifiers.new('c', 'COLLISION'); o.collision.thickness_outer = t; o.collision.cloth_friction = friction; return o
def subset(name, keep):
    ix = -np.ones(len(Bp), int); k = np.nonzero(keep)[0]; ix[k] = np.arange(len(k)); return mk(name, Bp[k], [[ix[i] for i in p.vertices] for p in body.data.polygons if all(keep[i] for i in p.vertices)])
def wsum(*ns): return sum(BW[:, BN.index(n)] for n in ns)
def tubeo(name, pts, rad, n=20):
    pts = np.array(pts, float); R = np.array(rad, float); VV = []
    for i, p in enumerate(pts):
        d = unit(pts[min(i + 1, len(pts) - 1)] - pts[max(i - 1, 0)]); u = unit(np.cross(d, (0, 1, 0)) if abs(d[1]) < .9 else np.cross(d, (1, 0, 0))); w = np.cross(d, u)
        VV += [p + R[i] * (math.cos(t) * u + math.sin(t) * w) for t in np.linspace(0, 2 * math.pi, n, endpoint=False)]
    f = [(j * n + i, j * n + (i + 1) % n, (j + 1) * n + (i + 1) % n, (j + 1) * n + i) for j in range(len(pts) - 1) for i in range(n)]
    o = mk(name, VV, f); bm = bmesh.new(); bm.from_mesh(o.data); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bm.to_mesh(o.data); bm.free(); return o
arm = lambda S: [P[S + 'Arm'], P[S + 'ForeArm'], P[S + 'Hand']]
trunk = lambda grow, y0=.86, y1=1.555: mk('Trunk', ring(np.tile(np.linspace(0, 360, 48, endpoint=False), (30, 1)), np.linspace(y1, y0, 30)[:, None], grow).reshape(-1, 3), gridfaces(48, 30, True))
def run(name, P0, pin, colliders, frames=60, mass=.35, tension=20, bend=2., shear=8, gravity=1., faces=None, closed=False, quality=10, dist=.003, selfc=False, shrink=0., wind=None, damp=8, pull=None, thick=.004):
    nv, nu = P0.shape[:2]; o = mk('cloth_' + name, P0.reshape(-1, 3), faces or gridfaces(nu, nv, closed))
    g_ = o.vertex_groups.new(name='pin'); w = np.broadcast_to(pin, (nv, nu)).ravel()
    for i in np.nonzero(w > 0)[0]: g_.add([int(i)], float(w[i]), 'REPLACE')
    m = o.modifiers.new('cloth', 'CLOTH'); s = m.settings; s.quality = quality; s.mass = mass / 10; s.air_damping = 2; s.tension_stiffness = s.compression_stiffness = tension; s.shear_stiffness = shear; s.bending_stiffness = bend; s.tension_damping = s.compression_damping = s.shear_damping = damp; s.bending_damping = 1.5
    s.vertex_group_mass = 'pin'; s.effector_weights.gravity = gravity; s.shrink_min = shrink
    c = m.collision_settings; c.use_collision = True; c.distance_min = dist; c.collision_quality = 4; c.use_self_collision = selfc; c.self_distance_min = .004
    m.point_cache.frame_start = 1; m.point_cache.frame_end = frames
    for x in colliders: collide(x, thick) if not any(q.type == 'COLLISION' for q in x.modifiers) else None
    if wind:
        e = bpy.data.objects.new('wind', None); link(e); bpy.context.view_layer.objects.active = e; e.select_set(True); bpy.ops.object.forcefield_toggle(); e.field.type = 'WIND'; e.field.strength = wind[0]; e.field.flow = .5; e.rotation_euler = V(wind[1]).to_track_quat('Z', 'Y').to_euler()
    sc.frame_start, sc.frame_end = 1, frames
    for f in range(1, frames + 1): sc.frame_set(f)
    dg = bpy.context.evaluated_depsgraph_get(); me = o.evaluated_get(dg).to_mesh(); R = np.empty(len(me.vertices) * 3, np.float32); me.vertices.foreach_get('co', R); R = R.reshape(nv, nu, 3).astype(float)
    np.savez(os.path.join(WORK, f'sim_{name}.npz'), P=R, P0=P0); say(name, 'fell', 'moved', np.abs(R - P0).max().round(3), 'finite', np.isfinite(R).all())
    for x in list(bpy.data.objects):
        if x is not body: bpy.data.objects.remove(x)
    return R
hide = lambda: None
# --- a trouser leg: from his hip to inside the boot's cuff, cut longer than his leg so that it gathers over the boot and behind the knee
if 'trouser' in ONLY:
    k = 1; nu, nv = 48, 84; leg = subset('leg', (Bp[:, 0] > -.004) & (Bp[:, 2] < .99) & (wsum('LeftUpLeg', 'LeftLeg', 'LeftFoot', 'Hips') > .5))
    hs = np.linspace(1.0, .345, nv); cx = np.interp(hs, [.4, .5, .8, .94, 1.], [.09, .091, .0905, .088, .085]); r = np.interp(hs, [.345, .39, .425, .47, .58, .72, .86, 1.0], [.054, .056, .062, .066, .069, .080, .094, .10]); cy = np.interp(hs, [.375, .5, .72, 1.], [.0, -.012, -.004, .002])
    th = np.linspace(0, 2 * np.pi, nu, endpoint=False); P0 = np.zeros((nv, nu, 3))
    P0[..., 0] = cx[:, None] + np.sin(th) * r[:, None]; P0[..., 1] = cy[:, None] - np.cos(th) * r[:, None] * 1.05; P0[..., 2] = hs[:, None]
    P0[..., 0] = np.maximum(P0[..., 0], .004)            # (the two legs meet between them)
    pin = np.zeros((nv, 1)); pin[:5] = 1; pin[-4:] = 1
    run('trouser', P0, pin, [leg], frames=60, mass=.3, tension=12, bend=9, shear=3, shrink=-.06, closed=True, dist=.003, quality=7)
# --- a sleeve: under the cape at the shoulder to under the bracer, cut long, so that it folds at the elbow
if 'sleeve' in ONLY:
    nu, nv = 40, 76; S, E, H = arm('Left'); armo = subset('arm', (Bp[:, 0] > .13) & (wsum('LeftArm', 'LeftForeArm', 'LeftHand') > .4))
    L1, L2 = np.linalg.norm(E - S), np.linalg.norm(H - E); d1, d2 = unit(E - S), unit(H - E); ts = np.linspace(-.02, L1 + L2 * .62, nv); C = np.array([S + d1 * t if t < L1 else E + d2 * (t - L1) for t in ts]); C = np.stack([np.convolve(np.pad(C[:, i], 6, 'edge'), np.ones(13) / 13, 'valid') for i in range(3)], 1); C[0] = S - d1 * .02
    r = np.interp(ts, [0, .06, .15, L1 - .03, L1 + .05, L1 + L2 * .62], [.064, .066, .062, .056, .054, .046]); th = np.linspace(0, 2 * np.pi, nu, endpoint=False); P0 = np.zeros((nv, nu, 3))
    for j in range(nv):
        d = unit(C[min(j + 1, nv - 1)] - C[max(j - 1, 0)]); f = unit(np.array([0, -1, 0]) - d * np.dot(d, (0, -1, 0))); w = np.cross(f, d); w = w if w[0] > 0 else -w
        P0[j] = C[j] + r[j] * (np.cos(th)[:, None] * f + np.sin(th)[:, None] * w)
    pin = np.zeros((nv, 1)); pin[:5] = 1; pin[-5:] = 1
    run('sleeve', P0, pin, [armo], frames=60, mass=.25, tension=12, bend=7, shear=3, shrink=-.075, closed=True, dist=.003, quality=7)
# --- the cape over his shoulders: open in front, a notch cut up the middle of its back
CAPE_A0 = 34
if 'cape' in ONLY:
    nu, nv = 181, 48; A = np.linspace(CAPE_A0, 360 - CAPE_A0, nu); t = np.linspace(0, 1, nv)[:, None]; q = np.abs(A - 180) / (180 - CAPE_A0)          # (q: 0 at the middle of his back, 1 at the front edges)
    tk = [0, .14, .28, .42, .60, .82, 1]; rx = np.interp(t, tk, [.083, .150, .203, .234, .262, .291, .312]); ry = np.interp(t, tk, [.079, .100, .124, .142, .158, .174, .186]); y = np.interp(t, tk, [1.530, 1.521, 1.503, 1.472, 1.418, 1.352, 1.300])
    notch = np.maximum(0, 1 - q / .105); hem = np.interp(q, [0, .105, .3, .5, .72, .9, 1], [-.046, -.044, -.024, .006, .004, -.012, -.020]); hem = hem + notch * .145
    fold = smooth(t, .35, 1) * (.011 * np.sin(q * 15 + .6 + np.where(A < 180, 0, .5)) + .006 * np.sin(q * 31 + 2 * t))
    sn, cs = np.sin(np.radians(A)), np.cos(np.radians(A)); n = 2.08; rr = (np.abs(sn) ** n + np.abs(cs) ** n) ** (-1 / n)
    P0 = np.zeros((nv, nu, 3)); P0[..., 0] = sn * rr * (rx + fold); P0[..., 1] = .004 - cs * rr * (ry + fold); P0[..., 2] = y + hem * t ** 1.5
    # (its front edges fall straight from his collar over the front of his arms)
    pin = np.zeros((nv, nu)); pin[:4] = 1; pin[4:9] = np.linspace(.9, 0, 5)[:, None]; e_ = np.minimum(np.arange(nu), np.arange(nu)[::-1]); pin = np.maximum(pin, np.clip(1 - (e_ - 2) / 8, 0, 1)[None] * .999); pin = np.maximum(pin, .55)
    arms = [tubeo('arm' + S, [P[S + 'Arm'] + g(-.05 * k, .01, 0), P[S + 'Arm'], lerp(P[S + 'Arm'], P[S + 'ForeArm'], .5), P[S + 'ForeArm'], P[S + 'Hand']], [.045, .058, .058, .054, .045]) for S, k in SIDES]; caps = []
    for S, k in SIDES: o = mk('sh' + S, *(lambda v, f: (v, f))(*[(lambda bm: ([tuple(x.co) for x in bm.verts], [[q.index for q in fc.verts] for fc in bm.faces]))(b) for b in [bmesh.new()] if (bmesh.ops.create_uvsphere(b, u_segments=20, v_segments=14, radius=1), b.verts.index_update())][0])); o.data.transform(Matrix.Translation(V(P[S + 'Arm'] + g(-.012 * k, -.012, 0))) @ Matrix.Diagonal((.050, .056, .050, 1))); caps.append(o)
    run('cape', P0, pin, [trunk(.016, .9, 1.515), *arms, *caps], frames=60, mass=.5, tension=25, bend=26, shear=12, quality=8, dist=.005)
# --- the skirts of his coat: from his belt to below his knees, open in front, slit behind, its front corners hung low
if 'skirt' in ONLY:
    nu, nv = 181, 72; s = np.linspace(-1, 1, nu); t = np.linspace(0, 1, nv)[:, None]; q = 1 - np.abs(s)     # (s: -1 his left front edge .. 0 the slit .. 1 his right; q: 0 at the front edge, 1 at the slit)
    top = 1.095; a_top, a_hem = 24, 50; af = lerp(a_top, a_hem, smooth(t, 0, 1.1)); yq = top + ((np.interp(1., [0, 1], [.285, .405])) - top) * t; sl = 11. * smooth(yq, .84, .40); am = 180 - sl * smooth(q, .35, 1); ang = np.where(s < 0, af + (am - af) * q, 360 - af - (am - af) * q)      # (the slit opens downward, by the pattern)
    hem = np.interp(q, [0, .12, .3, .55, .8, .93, 1], [.285, .33, .395, .425, .425, .415, .405]); y = top + (hem - top) * t
    rx = np.interp(y, [.28, .45, .7, .9, 1.0, 1.095], [.384, .344, .276, .210, .178, .149]); ry = np.interp(y, [.28, .45, .7, .9, 1.0, 1.095], [.300, .268, .210, .157, .132, .113]); n = 2.15; sn, cs = np.sin(np.radians(ang)), np.cos(np.radians(ang)); rr = (np.abs(sn) ** n + np.abs(cs) ** n) ** (-1 / n)
    wav = 1 + smooth(t, .12, 1) * (.066 * np.sin(np.pi * 2 * (q * 3.3 + .12) + .7 * s) + (.034 * np.sin(np.pi * 2 * (q * 5.7 + .4) - 1.6 * s + 1.1 * t)))
    P0 = np.zeros((nv, nu, 3)); P0[..., 0] = sn * rr * rx * wav; P0[..., 1] = -cs * rr * ry * wav; P0[..., 2] = y
    mid = nu // 2; js = int(np.argmin(np.abs(y[:, mid] - .84)))                # (slit up to here: the middle column is opened a little, and no face joins across it)
    F = gridfaces(nu, nv, False, lambda i, j: False); keep = []
    P1 = np.concatenate([P0[:, :mid + 1], P0[:, mid:]], 1); nu1 = nu + 1     # (the middle column twice: his left half's edge and his right half's)
    for j in range(nv): e = 0. if j <= js else abs(P0[j, mid, 0]) + .002; P1[j, mid, 0] = e; P1[j, mid + 1, 0] = -e
    weld = {j * nu1 + mid + 1: j * nu1 + mid for j in range(js + 1)}
    F = [tuple(weld.get(i, i) for i in f) for f in gridfaces(nu1, nv, False, lambda i, j: i == mid)]
    pin = np.zeros((nv, nu1)); pin[:4] = 1; pin[4:11] = np.linspace(.8, .07, 7)[:, None]
    pin = np.maximum(pin, .07)
    for j in range(js + 1): pin[j, mid + 1] = 1
    legs = subset('legs', (Bp[:, 2] < 1.0) & (wsum('LeftUpLeg', 'LeftLeg', 'LeftFoot', 'RightUpLeg', 'RightLeg', 'RightFoot', 'Hips') > .5)); set_coords(legs, coords(legs) + normals(legs) * .016)
    cuffs = [tubeo('cuff' + S, [g(.09 * k, .455, .005), g(.09 * k, .33, .005), g(.09 * k, .1, 0)], [.088, .08, .07]) for S, k in SIDES]
    R = run('skirt', P1, pin, [trunk(.014, .86, 1.12), legs, *cuffs], faces=F, frames=60, mass=.45, tension=25, bend=4, shear=10, quality=8, dist=.005, gravity=.8)
    R[:js + 1, mid + 1] = R[:js + 1, mid]; np.savez(os.path.join(WORK, 'sim_skirt.npz'), P=R, P0=P1, js=js, mid=mid)
if a and a[0] != 'show': sys.exit(0)
# --- all of it, to look at
bpy.data.objects['Body'].hide_render = False
from pathlib import Path
for nm, col in (('trouser', (.02, .018, .03)), ('sleeve', (.03, .03, .05)), ('cape', (.03, .028, .05)), ('skirt', (.035, .025, .07))):
    f = Path(WORK) / f'sim_{nm}.npz'
    if not f.exists(): continue
    d = np.load(f); R = d['P']; nv, nu = R.shape[:2]; mat = bpy.data.materials.new(nm); mat.use_nodes = True; b = next(n for n in mat.node_tree.nodes if n.type == 'BSDF_PRINCIPLED'); b.inputs['Base Color'].default_value = (*[c * 5 for c in col], 1); b.inputs['Roughness'].default_value = .8
    fs = gridfaces(nu, nv, nm in ('trouser', 'sleeve'), (lambda i, j: i == d['mid'] and True) if nm == 'skirt' else None)
    for m in ((1, -1) if nm in ('trouser', 'sleeve') else (1,)): o = mk('sim_' + nm, R.reshape(-1, 3) * [m, 1, 1], fs); o.data.materials.append(mat)
bpy.ops.wm.save_as_mainfile(filepath=os.path.join(WORK, 'sim.blend')); say('done')
