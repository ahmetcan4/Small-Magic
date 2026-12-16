"""The MakeHuman man -> his face, his proportions on the game's bones, in the modelling pose. Writes work/body.blend (Body, EyeL/R) and work/body.npz."""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from common import *
bpy.ops.wm.open_mainfile(filepath=os.path.join(BASE, 'human0.blend'))
src = next(o for o in bpy.data.objects if o.type == 'MESH'); rig = next(o for o in bpy.data.objects if o.type == 'ARMATURE'); say(src.name, len(src.data.vertices), tuple(src.scale))
kb = src.data.shape_keys.key_blocks; n = len(src.data.vertices)
def key(k): b = np.empty(n * 3, np.float32); k.data.foreach_get('co', b); return b.reshape(-1, 3).astype(float)
B0 = key(kb[0]); X = B0.copy()
for k in kb[1:]: X += k.value * (key(k) - B0)
def target(name, amt):
    """a MakeHuman slider, by its file's name (both sides with '*')"""
    for nm in ([name.replace('*', s) for s in 'lr'] if '*' in name else [name]):
        f = os.path.join(BASE, 'targets', nm + '.target.gz'); hit = False
        for l in gzip.open(f, 'rt'):
            if l.startswith('#') or not l.strip(): continue
            i, x, y, z = l.split()[:4]; X[int(i)] += amt * .1 * np.array([float(x), -float(z), float(y)]); hit = True
        assert hit, nm
FACE = json.load(open(os.path.join(HERE, 'face.json')))
for k, a in FACE.items(): target(k, a)
vg = {v.name: v.index for v in src.vertex_groups}; nb = {v.index: v.name for v in src.vertex_groups}
Wt = {}
for v in src.data.vertices:
    for gr in v.groups: Wt.setdefault(nb[gr.group], []).append((v.index, gr.weight))
def members(name, t=.5): return np.array([i for i, w in Wt.get(name, []) if w > t])
def jcentre(name): return X[members('joint-' + name)].mean(0)
# his joints now, as the cubes say
J = {'Hips': jcentre('pelvis'), 'Neck': jcentre('neck'), 'Head': jcentre('head'), 'HeadTop_End': jcentre('head-2')}
for S, s in (('Left', 'l'), ('Right', 'r')):
    J[S + 'Shoulder'] = jcentre(f'{s}-clavicle'); J[S + 'Arm'] = jcentre(f'{s}-shoulder'); J[S + 'ForeArm'] = jcentre(f'{s}-elbow'); J[S + 'Hand'] = jcentre(f'{s}-hand')
    for i, f in enumerate(('Thumb', 'Index', 'Middle', 'Ring', 'Pinky')):
        for j in range(4): J[f'{S}Hand{f}{j + 1}'] = jcentre(f'{s}-finger-{i + 1}-{j + 1}')
    J[S + 'UpLeg'] = jcentre(f'{s}-upper-leg'); J[S + 'Leg'] = jcentre(f'{s}-knee'); J[S + 'Foot'] = jcentre(f'{s}-ankle'); J[S + 'ToeBase'] = jcentre(f'{s}-foot-1')
rb = {b.name.replace('mixamorig:', ''): np.array(rig.matrix_world @ b.head_local) for b in rig.data.bones}
for k in ('Spine', 'Spine1', 'Spine2'): J[k] = rb[k]
say('height', X[members('body')][:, 2].max() - X[members('body')][:, 2].min(), {k: np.round(v, 3).tolist() for k, v in J.items() if 'Hand' not in k})
names = [b for b in ORDER if 'mixamorig:' + b in vg]; WM = np.zeros((n, len(names)))
for j, b in enumerate(names):
    for i, w in Wt['mixamorig:' + b]: WM[i, j] = w
# (what the rig weights say nothing of, his eyes and teeth, goes with his head)
bare = WM.sum(1) < 1e-4; bodyv = np.zeros(n, bool); bodyv[members('body')] = True; say('body points no bone holds', int((bare & bodyv).sum()), X[bare & bodyv][:4].round(3).tolist())
have = np.nonzero(bodyv & ~bare)[0]
for i in np.nonzero(bare & bodyv)[0]: WM[i] = WM[have[np.argmin(((X[have] - X[i]) ** 2).sum(1))]]      # (a point of his skin no bone holds goes with its neighbour)
WM[bare & ~bodyv, names.index('Head')] = 1; WM /= WM.sum(1, keepdims=True)
# each bone: from where it is to where it must be in the pose he is modelled in, as long as the game's; as thick as `thick`
HEADK = .97
# His trunk is fitted whole, not bone by bone: MakeHuman's spine runs where vertebrae do, up to 5 cm behind the game's straight one, and joint laid on joint
# pushed his ribs forward by as much. Heights go from joints to joints; depth keeps its own middle; width narrows only toward the game's shoulders.
TRUNK = ('Hips', 'Spine', 'Spine1', 'Spine2', 'Neck', 'LeftShoulder', 'RightShoulder')
def trunkfit(Q):
    hz = [J['LeftUpLeg'][2], J['LeftArm'][2], J['Neck'][2]]; pz = [P['LeftUpLeg'][2], P['LeftArm'][2] + .004, P['Neck'][2]]; z = Q[:, 2]; zz = np.interp(z, hz, pz); zz = np.where(z < hz[0], pz[0] + (z - hz[0]) * kbody, np.where(z > hz[2], pz[2] + (z - hz[2]) * kbody, zz))
    kw = P['LeftArm'][0] / J['LeftArm'][0]; kx = lerp(kbody * .97, kw, smooth(z, hz[1] - .22, hz[1] - .02) * smooth(np.abs(Q[:, 0]), .07, .17)); return np.stack([Q[:, 0] * kx, (Q[:, 1] - YMID) * kbody, zz], 1)
YMID = -.008
Y = np.zeros_like(X)
kbody = (P['Neck'][2] - P['LeftFoot'][2]) / (J['Neck'][2] - J['LeftFoot'][2]); say('body scale', kbody)
for j, b in enumerate(names):
    t = TAIL.get(b)
    if b in TRUNK: A = np.eye(3) * kbody; mats = globals().get('mats', {}); mats[b] = A; Y += WM[:, j:j + 1] * trunkfit(X); continue
    if b in ('Head',): A = np.eye(3) * HEADK; Y += WM[:, j:j + 1] * ((X - J[b]) @ A.T + P[b] + [0, 0, .049]); continue
    if b.endswith('ToeBase') or t is None or t not in J: pk = PARENT[b]; A = mats[pk] if pk in mats else np.eye(3) * kbody
    else:
        ds, dt = J[t] - J[b], P[t] - P[b]; ls, lt = np.linalg.norm(ds), np.linalg.norm(dt); u = ds / ls; thick = kbody * (1.0 if 'Hand' not in b else 1.02)
        A = rot_between(ds, dt) @ (np.eye(3) * thick + np.outer(u, u) * (lt / ls - thick))
        # (a forearm and a hand are also rolled: the palm's way as the pose turns it)
        if b.endswith('Hand') or 'Hand' in b:
            S = 'Left' if b.startswith('Left') else 'Right'; side = lambda Q: Q[S + 'HandIndex1'] - Q[S + 'HandPinky1']
            d = unit(dt); a0 = A @ side(J); a1 = side(P); a0 = unit(a0 - d * a0.dot(d)); a1 = unit(a1 - d * a1.dot(d)); A = axis_rot(d, math.degrees(math.atan2(np.cross(a0, a1).dot(d), a0.dot(a1)))) @ A
    if 'mats' not in globals(): mats = {}
    mats[b] = A; Y += WM[:, j:j + 1] * ((X - J[b]) @ A.T + P[b])
# (then by eye, all of him at once: shoulders that slope from his neck instead of standing level with it, a broad chest, a drawn-in waist)
ax, zt = np.abs(Y[:, 0]), Y[:, 2]; up = smooth(zt, 1.43, 1.50) * smooth(zt, 1.60, 1.54) * (WM[:, names.index('Head')] < .4)
Y[:, 2] += up * (.021 * np.exp(-((ax - .065) / .032) ** 2) - .013 * smooth(ax, .10, .165))
hold = sum(WM[:, names.index(b)] for b in TRUNK); kxy = 1 + .085 * np.exp(-((zt - 1.34) / .075) ** 2) - .07 * np.exp(-((zt - 1.12) / .07) ** 2); Y[:, 0] *= 1 + (kxy - 1) * smooth(hold, .3, .9)
# (his face, as the character sheet has it: face.py)
import face
me = src.data; faces = [tuple(p.vertices) for p in me.polygons]; hd = WM[:, names.index('Head')] > .5; isin = lambda g_: np.isin(np.arange(n), members(g_)); ebl = Y[members('helper-l-eye')]; e0 = (ebl.min(0) + ebl.max(0)) / 2; r0 = (ebl.max(0) - ebl.min(0))[0] / 2; hdn = WM[:, names.index('Head')] + WM[:, names.index('Neck')] > .5
Y, e1, MK = face.fit(Y, hdn, bodyv, isin('lips'), isin('ears'), e0, r0, say=say); fU = face.U; q = (Y - e1) / fU; qx = np.abs(Y[:, 0]) / fU
lidk = smooth(np.minimum(np.linalg.norm((Y - e1) * [1, .6, 1.2], axis=1), np.linalg.norm((Y - e1 * [-1, 1, 1]) * [1, .6, 1.2], axis=1)), .022, .032); bf = [f for f in faces if bodyv[f[0]]]; Y = face.soften(Y, bf, np.where(hd & bodyv & ~isin('ears'), .85, 0) * lidk * smooth(q[:, 2], -1.35, -1.05), 5)
# (the ball of the eye: what shows between his lids is a part of it, so they lie on it)
eb = np.array([e1[0], 0, e1[2]]); R_ = .0150; lu, lo_, inn, ou = (Y[MK[k]] for k in ('lidu', 'lidl', 'inner', 'outer')); eb[1] = (lu[1] + lo_[1]) / 2 + R_ * .93; say('eye', eb.round(4).tolist(), 'radius', R_, 'lids', lu.round(4).tolist(), lo_.round(4).tolist())
for s_ in (1, -1): c = eb * [s_, 1, 1]; d_ = Y - c; ln = np.linalg.norm(d_, axis=1); inr = bodyv & (ln < R_ * 1.035) & (d_[:, 1] < R_ * .3); Y[inr] = c + d_[inr] / ln[inr, None] * R_ * 1.035
for nm, s_ in (('l', 1), ('r', -1)): iy = members(f'helper-{nm}-eye'); c = Y[iy]; c = (c.min(0) + c.max(0)) / 2; Y[iy] = eb * [s_, 1, 1] + (Y[iy] - c) / np.linalg.norm(Y[iy] - c, axis=1).max() * R_
def part(name, keep):
    keep = set(keep.tolist()); ix = {}; fs = [f for f in faces if all(i in keep for i in f)]
    for f in fs:
        for i in f: ix.setdefault(i, len(ix))
    o = mk(name, Y[list(ix)], [[ix[i] for i in f] for f in fs]); return o, np.array(list(ix))
bpy.ops.wm.read_factory_settings(use_empty=True)
out = {}
for name, grp in (('Body', 'body'), ('EyeL', 'helper-l-eye'), ('EyeR', 'helper-r-eye'), ('LashL', 'helper-l-eyelashes-1'), ('LashR', 'helper-r-eyelashes-1'), ('LashL2', 'helper-l-eyelashes-2'), ('LashR2', 'helper-r-eyelashes-2')):
    o, ix = part(name, members(grp)); out[name] = ix; say(name, len(ix))
    o['ix'] = len(ix)
extra = {g_: np.isin(out['Body'], members(g_)) for g_ in ('lips', 'fingernails', 'ears', 'scalp')}
ee = Y[out['EyeL']]; np.savez(os.path.join(WORK, 'body.npz'), eyeR_=R_, names=names, W=WM[out['Body']], **{'is_' + k: v for k, v in extra.items()}, eyeL=(ee.min(0) + ee.max(0)) / 2, eyeR=Y[out['EyeR']].mean(0))
bpy.ops.wm.save_as_mainfile(filepath=os.path.join(WORK, 'body.blend')); say('saved')
