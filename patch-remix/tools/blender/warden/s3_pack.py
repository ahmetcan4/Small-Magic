"""The parts, made: L_* (the game's) and H_* (to bake from) in work/build.blend, and all that the painter and the exporter need in work/parts.npz.
A part that is mirrored is laid out once, so both sides share its picture."""
KINDS = sorted({p['kind'] for p in PARTS}); SWAP = lambda b: b.replace('Left', '#').replace('Right', 'Left').replace('#', 'Right')
ATLAS = 2048
for c in list(bpy.data.collections): bpy.data.collections.remove(c)
CL, CH = bpy.data.collections.new('LOW'), bpy.data.collections.new('HIGH'); sc.collection.children.link(CL); sc.collection.children.link(CH)
COLS = dict(coat=(.030, .026, .055), coatin=(.16, .05, .27), cape=(.020, .018, .034), capein=(.10, .04, .18), trouser=(.016, .015, .022), sleeve=(.020, .019, .036), coatbody=(.022, .020, .040), vest=(.095, .040, .165), vestin=(.05, .02, .09), shirt=(.62, .60, .60), lapel=(.12, .045, .21), lapelin=(.03, .025, .05), collarout=(.022, .020, .038), collarin=(.15, .05, .26), hood=(.018, .017, .028), hoodin=(.020, .015, .034), cravat=(.022, .021, .045), leather=(.17, .085, .045), bracer=(.15, .072, .038), bracerin=(.07, .035, .02), boot=(.11, .060, .036), cuff=(.13, .070, .042), cuffin=(.07, .04, .025), sole=(.035, .022, .016), brass=(.62, .42, .13), button=(.62, .42, .13), skin=(.68, .45, .34), hand=(.68, .45, .34), eye=(.6, .6, .62), lash=(.01, .01, .012), hair=(.012, .011, .017), book=(.15, .065, .035), page=(.66, .56, .38), gem=(.35, .09, .7), glass=(.40, .20, .68), cork=(.32, .18, .09), eclipse=(.18, .05, .34), scroll=(.62, .50, .32), sash=(.13, .05, .22))
def material(kind):
    m = bpy.data.materials.get('k_' + kind)
    if not m: m = bpy.data.materials.new('k_' + kind); m.use_nodes = True; b = next(n for n in m.node_tree.nodes if n.type == 'BSDF_PRINCIPLED'); b.inputs['Base Color'].default_value = (*COLS.get(kind, (1, 0, 1)), 1); b.inputs['Roughness'].default_value = .35 if kind in ('brass', 'button', 'glass', 'eye', 'gem') else .6 if kind in ('leather', 'boot', 'bracer', 'cuff', 'hair') else .85; b.inputs['Metallic'].default_value = 1. if kind in ('brass', 'button') else 0.
    return m
def obj(name, v, f, kind, col, angle=None):
    o = mk(name, v, f); sc.collection.objects.unlink(o); col.objects.link(o); o.data.materials.append(material(kind))
    if angle: o.data.set_sharp_from_angle(angle=math.radians(angle))
    return o
def mod(o, t, **k): m = o.modifiers.new(t, t); [setattr(m, a, b) for a, b in k.items()]; return m
tot = 0
for i, p in enumerate(PARTS):
    lo = obj('L_' + p['name'], p['V'], p['F'], p['kind'], CL, p['sharp']); p['obj'] = lo
    if p['hi'] is not None: hi = obj('H_' + p['name'], *p['hi'], p['kind'], CH, p['sharp'] if p['sharp'] and p['sharp'] < 60 else None); hs = p['sub']
    else:
        hi = obj('H_' + p['name'], p['V'], p['F'], p['kind'], CH, p['sharp']); hs = p['sub']
        if p['bevel']: mod(hi, 'BEVEL', width=p['bevel'], segments=3, limit_method='ANGLE', angle_limit=math.radians(30)); hi.data.shade_smooth(); mod(hi, 'WEIGHTED_NORMAL')
    if hs: mod(hi, 'SUBSURF', levels=hs, render_levels=hs)
    if p['mirror']:                       # (the fine one only to be looked at; nothing is baked from it)
        for src, col, pre in ((lo, CL, 'M_'), (hi, CH, 'N_')): m = src.copy(); m.name = pre + p['name']; m.scale.x = -1; col.objects.link(m)
    tris = sum(len(f) - 2 for f in p['F']) * (2 if p['mirror'] else 1); p['tris'] = tris; tot += tris
by = {}
for p in PARTS: by[p['kind']] = by.get(p['kind'], 0) + p['tris']
say('triangles', tot, sorted(by.items(), key=lambda x: -x[1]))
# ---------------------------------------------------------------- laid out flat
bpy.ops.object.select_all(action='DESELECT'); vl = bpy.context.view_layer
for p in PARTS:
    o = p['obj']; vl.objects.active = o; o.select_set(True); me = o.data; me.uv_layers.new(name='uv'); grid = p['uv'] == 'angle'
    bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT')
    if p['uv'] == 'hand':                 # (palm and back, parted along the sides of the fingers)
        bpy.ops.mesh.select_all(action='DESELECT'); bpy.ops.object.mode_set(mode='OBJECT'); nb = unit(W['LeftHand'] @ g(0, 1, 0)); fs = np.array([np.array(f.normal) @ nb > 0 for f in me.polygons])
        for _ in range(3):                 # (its ragged edge smoothed: a face goes with most of its neighbours)
            ef = {}; [ef.setdefault(k, []).append(f.index) for f in me.polygons for k in f.edge_keys]; nbv = np.zeros(len(fs)); ct = np.zeros(len(fs))
            for q in ef.values():
                if len(q) == 2: a_, b_ = q; nbv[a_] += fs[b_]; nbv[b_] += fs[a_]; ct[a_] += 1; ct[b_] += 1
            fs = np.where(nbv / np.maximum(ct, 1) > .6, True, np.where(nbv / np.maximum(ct, 1) < .4, False, fs))
        for e in me.edges: q = ef[e.key if e.key in ef else tuple(sorted(e.vertices))]; e.use_seam = bool(len(q) == 2 and fs[q[0]] != fs[q[1]])
        bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.uv.unwrap(method='ANGLE_BASED', margin=.004)
    elif p['uv'] == 'smart': bpy.ops.uv.smart_project(angle_limit=math.radians(50), island_margin=.01, scale_to_bounds=False)
    else:
        bpy.ops.uv.unwrap(method='CONFORMAL' if len(p['V']) < 12 else 'ANGLE_BASED', margin=.004)
    bpy.ops.object.mode_set(mode='OBJECT'); o.select_set(False)
def uvs(o): b = np.empty(len(o.data.loops) * 2, np.float32); o.data.uv_layers['uv'].data.foreach_get('uv', b); return b.reshape(-1, 2).astype(float)
def area(o, uv):
    X = coords(o); a3 = a2 = 0.
    for f in o.data.polygons:
        l = list(f.loop_indices); v = [X[i] for i in f.vertices]
        for k in range(1, len(l) - 1): a3 += np.linalg.norm(np.cross(v[k] - v[0], v[k + 1] - v[0])) / 2; e1, e2 = uv[l[k]] - uv[l[0]], uv[l[k + 1]] - uv[l[0]]; a2 += abs(e1[0] * e2[1] - e1[1] * e2[0]) / 2
    return a3, a2
for p in PARTS:
    o = p['obj']; uv = uvs(o); a3, a2 = area(o, uv); assert a2 > 1e-12, (p['name'], 'no picture'); k = math.sqrt(a3 / a2) * p['dens']; o.data.uv_layers['uv'].data.foreach_set('uv', (uv * k).astype(np.float32).ravel()); p['m2'] = a3
for p in PARTS: p['obj'].select_set(True)
vl.objects.active = PARTS[0]['obj']; bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.uv.select_all(action='SELECT')
bpy.ops.uv.pack_islands(rotate=True, rotate_method='ANY', scale=True, margin_method='FRACTION', margin=5. / ATLAS, shape_method='CONCAVE'); bpy.ops.object.mode_set(mode='OBJECT'); bpy.ops.object.select_all(action='DESELECT')
used = 0.; dens_ = {}
for p in PARTS: uv = uvs(p['obj']); a3, a2 = area(p['obj'], uv); used += a2; dens_[p['name']] = math.sqrt(a2 / a3) * ATLAS; assert uv.min() > -1e-4 and uv.max() < 1.0001, p['name']
say('atlas filled', round(used, 3), 'texels a metre', {k: int(dens_[k]) for k in ('Face', 'CoatL', 'Vest', 'Hood', 'Boot', 'BookCover')})
# ---------------------------------------------------------------- everything, in one
BONES = [b for b in ORDER if not b.endswith('_End') and not (b[-1] == '4' and 'Hand' in b)] + [e[0] for e in EXTRA]; BI = {b: i for i, b in enumerate(BONES)}
out = {k: [] for k in ('V', 'W', 'att', 'part', 'side')}; loops = {k: [] for k in ('vert', 'uv', 'nrm')}; faces, fpart, off = [], [], 0; names_, kinds_ = [], []
for i, p in enumerate(PARTS):
    names_.append(p['name']); kinds_.append(p['kind']); me = p['obj'].data; uv = uvs(p['obj']); nr = np.array([tuple(c.vector) for c in me.corner_normals]); lv = np.array([l.vertex_index for l in me.loops]); nvs = len(p['V']); Wm = np.zeros((nvs, len(BONES)))
    for b, x in p['w'].items():
        if b in BI: Wm[:, BI[b]] += x
        else: assert np.abs(x).max() < 1e-6, (p['name'], b)
    s_ = Wm.sum(1); assert s_.min() > .2 and abs(s_ - 1).max() < .25, (p['name'], s_.min(), s_.max()); Wm /= s_[:, None]
    for sd in ((1, -1) if p['mirror'] else (1,)):
        M_ = [sd, 1, 1]; Wm2 = Wm if sd > 0 else Wm[:, [BI[SWAP(b)] for b in BONES]]
        out['V'].append(p['V'] * M_); out['W'].append(Wm2); out['att'].append(p['att']); out['part'].append(np.full(nvs, i)); out['side'].append(np.full(nvs, sd)); base = sum(len(x) for x in loops['vert'])
        loops['vert'].append(lv + off); loops['uv'].append(uv); loops['nrm'].append(nr * M_)
        for f in me.polygons: l = list(f.loop_indices); l = l if sd > 0 else l[::-1]; faces += [(l[0] + base, l[k] + base, l[k + 1] + base) for k in range(1, len(l) - 1)]; fpart += [i] * (len(l) - 2)
        off += nvs
np.savez_compressed(os.path.join(WORK, 'parts.npz'), **{k: np.concatenate(v) for k, v in out.items()}, **{'l_' + k: np.concatenate(v) for k, v in loops.items()}, tris=np.array(faces), tpart=np.array(fpart), names=np.array(names_), kinds=np.array(kinds_), bones=np.array(BONES), extra_name=np.array([e[0] for e in EXTRA]), extra_parent=np.array([e[1] for e in EXTRA]), extra_head=np.array([e[2] for e in EXTRA]), extra_tail=np.array([e[3] for e in EXTRA]), mirrored=np.array([p['mirror'] for p in PARTS]))
vl.layer_collection.children['LOW'].hide_viewport = False; CL.hide_render = True
bpy.ops.wm.save_as_mainfile(filepath=os.path.join(WORK, 'build.blend')); say('points', off, 'bones', len(BONES), 'triangles', len(faces))
