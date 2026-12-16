"""Shared: the game's skeleton (warden.js REST), the pose he is modelled in (arms let down), skinning there and back, and mesh helpers.
Blender's axes throughout: x his left, -y the way he faces, z up. g(x, y, z) turns the game's (x left, y up, z ahead) into them."""
import bpy, bmesh, math, os, sys, json, time, gzip
import numpy as np
from mathutils import Vector as V, Matrix, Quaternion
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.dirname(HERE); BASE = os.path.join(ROOT, 'base'); WORK = os.path.join(ROOT, 'work'); os.makedirs(WORK, exist_ok=True)
T0 = time.time()
def say(*a): print('[w]', f'{time.time() - T0:6.1f}s', *a, flush=True)
def g(x, y, z): return np.array([x, -z, y], float)
REST, PARENT, ORDER = {}, {}, []
def joint(n, p, x, y, z): REST[n] = g(x, y, z); PARENT[n] = p; ORDER.append(n)
joint('Hips', None, 0, .99, 0); joint('Spine', 'Hips', 0, 1.09, 0); joint('Spine1', 'Spine', 0, 1.2, .005); joint('Spine2', 'Spine1', 0, 1.32, .005); joint('Neck', 'Spine2', 0, 1.5, 0); joint('Head', 'Neck', 0, 1.585, .008); joint('HeadTop_End', 'Head', 0, 1.77, .01)
FINGERS = {'Index': (.805, 1.445, .032, (.038, .024, .02)), 'Middle': (.81, 1.445, .01, (.042, .026, .022)), 'Ring': (.805, 1.443, -.012, (.038, .024, .02)), 'Pinky': (.793, 1.44, -.032, (.03, .019, .017))}
THUMB = ((.735, 1.43, .028), (.762, 1.424, .056), (.786, 1.42, .073), (.806, 1.418, .086))
SIDES = (('Left', 1), ('Right', -1))
for S, k in SIDES:
    joint(S + 'Shoulder', 'Spine2', .05 * k, 1.45, 0); joint(S + 'Arm', S + 'Shoulder', .18 * k, 1.445, -.005); joint(S + 'ForeArm', S + 'Arm', .455 * k, 1.445, -.005); joint(S + 'Hand', S + 'ForeArm', .71 * k, 1.445, 0)
    for f, (x, y, z, L) in FINGERS.items():
        px = x; joint(f'{S}Hand{f}1', S + 'Hand', px * k, y, z)
        for i in range(3): px += L[i]; joint(f'{S}Hand{f}{i + 2}', f'{S}Hand{f}{i + 1}', px * k, y, z)
    for i, (x, y, z) in enumerate(THUMB): joint(f'{S}HandThumb{i + 1}', f'{S}HandThumb{i}' if i else S + 'Hand', x * k, y, z)
for S, k in SIDES:
    joint(S + 'UpLeg', 'Hips', .09 * k, .94, 0); joint(S + 'Leg', S + 'UpLeg', .09 * k, .5, .008); joint(S + 'Foot', S + 'Leg', .09 * k, .075, -.012); joint(S + 'ToeBase', S + 'Foot', .09 * k, .015, .115); joint(S + 'Toe_End', S + 'ToeBase', .09 * k, .015, .2)
TAIL = {}
for b in ORDER:
    c = next((x for x in ORDER if PARENT[x] == b), None)
    if c: TAIL[b] = c
for S, _ in SIDES: TAIL[S + 'Hand'] = S + 'HandMiddle1'
def unit(v): v = np.asarray(v, float); return v / np.linalg.norm(v)
def rot_between(a, b): q = V(unit(a)).rotation_difference(V(unit(b))); return np.array(q.to_matrix())
def axis_rot(ax, deg): return np.array(Quaternion(V(unit(ax)), math.radians(deg)).to_matrix())
# ---- the pose he is modelled in: his arms let down and a little out, his elbows easy, his fingers a little curled. W[b]: how b is turned (world), P[b]: where it is
W, P = {}, {}
def _pose():
    for b in ORDER:
        p = PARENT[b]
        if p is None: W[b] = np.eye(3); P[b] = REST[b].copy(); continue
        P[b] = P[p] + W[p] @ (REST[b] - REST[p]); W[b] = W[p]
        S = 'Left' if b.startswith('Left') else 'Right'; k = 1 if S == 'Left' else -1; n = b[len(S):]
        if n == 'Arm': W[b] = rot_between(REST[TAIL[b]] - REST[b], g(.40 * k, -1, -.02))
        elif n == 'ForeArm':
            d = REST[TAIL[b]] - REST[b]; W[b] = rot_between(W[p] @ d, g(.30 * k, -1, .2)) @ W[p]
            W[b] = axis_rot(g(.30 * k, -1, .2), 12 * k) @ W[b]      # (the hand hangs thumb forward: part of the turn is the forearm's, part the wrist's)
        elif n == 'Hand': W[b] = axis_rot(g(.24 * k, -1, .22), 12 * k) @ rot_between(W[p] @ (REST[TAIL[b]] - REST[b]), g(.24 * k, -1, .22)) @ W[p]
        elif n.startswith('Hand') and n[4:-1] in FINGERS and n[-1] != '4':
            W[b] = W[p] @ axis_rot((0, 1, 0), k * (10 + 6 * int(n[-1])))
_pose()
def to_rest(pts, w, names):
    """points skinned in the modelling pose (w: n x bones) -> where they are as he stands to be skinned (REST): the inverse of the blend."""
    A = np.zeros((len(pts), 3, 3)); t = np.zeros((len(pts), 3))
    for j, b in enumerate(names):
        c = w[:, j]
        if not c.any(): continue
        if b in W: R, o = W[b], P[b] - W[b] @ REST[b]
        else: R, o = np.eye(3), np.zeros(3)
        A += c[:, None, None] * R; t += c[:, None] * o
    return np.linalg.solve(A, (pts - t)[..., None])[..., 0], A
# (the head's parts were first drawn round a bigger, lower head; his is a hero's now, about eight and a half of them to his height)
def headed(q, sx=.894, sy=.894, sz=.894):
    """game-space points (x, y, z ahead) from that head to this one"""
    q = np.array(q, float); return np.stack([q[..., 0] * sx, (q[..., 1] - 1.599) * sy + 1.634, (q[..., 2] - .008) * sz + .008], -1)
# ---- meshes
def smooth(x, a, b): t = np.clip((np.asarray(x, float) - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)
def lerp(a, b, t): return a + (b - a) * t
def coords(o): b = np.empty(len(o.data.vertices) * 3, np.float32); o.data.vertices.foreach_get('co', b); return b.reshape(-1, 3).astype(float)
def set_coords(o, p): o.data.vertices.foreach_set('co', np.asarray(p, np.float32).ravel()); o.data.update()
def normals(o): b = np.empty(len(o.data.vertices) * 3, np.float32); o.data.vertices.foreach_get('normal', b); return b.reshape(-1, 3).astype(float)
def link(o): bpy.context.scene.collection.objects.link(o); return o
def mk(name, verts, faces, shade=True):
    me = bpy.data.meshes.new(name); me.from_pydata([tuple(map(float, v)) for v in verts], [], [tuple(map(int, f)) for f in faces]); me.update()
    if shade: me.shade_smooth()
    return link(bpy.data.objects.new(name, me))
def applied(o):
    dg = bpy.context.evaluated_depsgraph_get(); me = bpy.data.meshes.new_from_object(o.evaluated_get(dg), preserve_all_data_layers=True, depsgraph=dg); o.modifiers.clear(); o.data = me; return o
def noise3(p, seed=0):
    """value noise at points (n, 3), about -1..1"""
    p = np.asarray(p, float) + seed * 17.31; i = np.floor(p).astype(np.int64); f = p - i; f = f * f * (3 - 2 * f); out = 0
    def h(a): n = (a[:, 0] * 374761393 + a[:, 1] * 668265263 + a[:, 2] * 2147483647 + seed * 1274126177) & 0xffffffff; n = ((n ^ (n >> 13)) * 1274126177) & 0xffffffff; return ((n ^ (n >> 16)) & 0xffff) / 32767.5 - 1
    for x in (0, 1):
        for y in (0, 1):
            for z in (0, 1): out = out + h(i + [x, y, z]) * (f[:, 0] if x else 1 - f[:, 0]) * (f[:, 1] if y else 1 - f[:, 1]) * (f[:, 2] if z else 1 - f[:, 2])
    return out
