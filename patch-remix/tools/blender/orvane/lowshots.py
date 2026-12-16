"""The baked low model, with the same cameras as shots.py: blender -b low/low.blend -P lowshots.py -- outdir view,view [px] [samples]"""
import bpy, os
sc = bpy.context.scene
I = bpy.data.images
for o in sc.objects:
    if o.type != 'MESH' or not o.name.endswith('_x'): continue
    for k, m in enumerate(o.data.materials):
        nm = 'G_' + m.name
        if nm not in bpy.data.materials:
            g = bpy.data.materials.new(nm); g.use_nodes = True; N, L = g.node_tree.nodes, g.node_tree.links; b = N['Principled BSDF']; al = N.new('ShaderNodeTexImage'); al.image = I['alb']; nr = N.new('ShaderNodeTexImage'); nr.image = I['nrm']; fi = N.new('ShaderNodeTexImage'); fi.image = I['fis']; tn = N.new('ShaderNodeNormalMap')
            L.new(al.outputs[0], b.inputs['Base Color']); L.new(nr.outputs[0], tn.inputs['Color']); L.new(tn.outputs[0], b.inputs['Normal']); r = m.name.split('_')[0]; b.inputs['Roughness'].default_value = .42 if 'feather' in m.name else dict(obsidian=.28, metal=.32, mask=.2, skin=.45).get(r, .88); b.inputs['Metallic'].default_value = dict(obsidian=.35, metal=.9, mask=.3, skin=.25).get(r, 0)
            s = N.new('ShaderNodeSeparateColor'); L.new(fi.outputs[0], s.inputs[0]); b.inputs['Emission Color'].default_value = (1, .16, .03, 1); L.new(s.outputs[0], b.inputs['Emission Strength'])
            if r == 'halo': b.inputs['Emission Strength'].default_value = 3; [L.remove(x) for x in list(b.inputs['Emission Strength'].links)]
        o.data.materials[k] = bpy.data.materials[nm]
exec(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'shots.py')).read())
