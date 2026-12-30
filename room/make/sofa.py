# Two pieces of black leather furniture: a sofa for two and an armchair. Rounded blocks, with cushions that have been sat on.
import bpy, sys, struct, numpy as np
from mathutils import noise, Vector
OUT = sys.argv[1]
def block(c, size, r, puff=0.0, crease=0.0, cuts=7, lean=0.0, seed=0.0):
    bpy.ops.mesh.primitive_cube_add(size=1); o = bpy.context.object; me = o.data; bpy.ops.object.mode_set(mode="EDIT"); bpy.ops.mesh.subdivide(number_cuts=cuts); bpy.ops.object.mode_set(mode="OBJECT")
    s = np.array(size) / 2
    for v in me.vertices:
        p = np.array(v.co) * 2; p = np.sign(p) * np.abs(p) ** 0.72 if cuts > 3 else p  # more points near the edges, where it bends
        q = p * s; k = np.clip(q, -(s - r), s - r); d = q - k; n = np.linalg.norm(d); q = k + (d / n * r if n > 1e-9 else d)
        for a in range(3):  # stuffing pushes the middle of each side out
            b, e = [i for i in range(3) if i != a]; q[a] += np.sign(p[a]) * (abs(p[a]) ** 6) * puff * (1 - p[b] ** 2) * (1 - p[e] ** 2)
        if crease: w = Vector((q[0] * 5 + seed, q[1] * 5, q[2] * 5)); q += crease * np.array([noise.noise(w), noise.noise(w + Vector((9, 0, 0))), noise.noise(w + Vector((0, 9, 0)))]) + crease * 0.8 * np.array([0, 0, abs(noise.noise(w * 2.2)) - 0.3])
        if lean: q[1] -= q[2] * lean
        v.co = Vector(q + np.array(c))
    for f in me.polygons: f.use_smooth = True
    return o
def seat(n):
    bpy.ops.object.select_all(action="DESELECT"); w = 0.74 * n; P = []  # x across, y away from us, z up
    P.append(block((0, 0.02, 0.24), (w + 0.06, 0.9, 0.24), 0.04, cuts=5)); P.append(block((0, 0.42, 0.52), (w + 0.5, 0.2, 0.72), 0.075, 0.015, 0.006, lean=-0.06))
    for s in (-1, 1): P.append(block((s * (w / 2 + 0.14), 0.0, 0.37), (0.26, 0.98, 0.56), 0.08, 0.022, 0.007, seed=s * 3))
    for i in range(n):
        x = (i - (n - 1) / 2) * 0.74; P.append(block((x, -0.07, 0.44), (0.735, 0.82, 0.2), 0.07, 0.055, 0.016, seed=i * 7 + 1)); P.append(block((x, 0.27, 0.68), (0.72, 0.2, 0.44), 0.085, 0.06, 0.02, lean=-0.2, seed=i * 5 + 2))
    for s in (-1, 1): [P.append(block((s * (w / 2 + 0.12), y, 0.05), (0.06, 0.06, 0.1), 0.008, cuts=1)) for y in (-0.4, 0.4)]
    bpy.ops.object.select_all(action="DESELECT"); [o.select_set(True) for o in P]; bpy.context.view_layer.objects.active = P[0]; bpy.ops.object.join(); return bpy.context.object
bpy.ops.wm.read_factory_settings(use_empty=True); sc = bpy.context.scene; sc.render.engine = "CYCLES"; sc.cycles.samples = 128; sc.world = bpy.data.worlds.new("w"); out = bytearray(b"SEAT")
for n in (2, 1):
    o = seat(n); me = o.data; m = bpy.data.materials.new("m"); m.use_nodes = True; me.materials.clear(); me.materials.append(m); bpy.ops.mesh.primitive_plane_add(size=6); floor = bpy.context.object
    me.color_attributes.new("ao", "FLOAT_COLOR", "POINT"); me.color_attributes.active_color = me.color_attributes["ao"]; bpy.ops.object.select_all(action="DESELECT"); o.select_set(True); bpy.context.view_layer.objects.active = o; sc.world.light_settings.distance = 0.7; bpy.ops.object.bake(type="AO", target="VERTEX_COLORS")
    ao = np.empty(len(me.vertices) * 4, np.float32); me.color_attributes["ao"].data.foreach_get("color", ao); ao = ao.reshape(-1, 4)[:, 0]; me.calc_loop_triangles(); V = np.array([v.co for v in me.vertices]); N = np.array([v.normal for v in me.vertices]); T = np.array([t.vertices for t in me.loop_triangles])
    V, N = V[:, [0, 2, 1]] * [1, 1, -1], N[:, [0, 2, 1]] * [1, 1, -1]  # y up, z towards us
    out += struct.pack("<HH", len(V), len(T)) + np.round(V * 12000).astype("<i2").tobytes() + np.round(N * 127).astype("i1").tobytes() + np.round(np.clip(ao, 0, 1) * 255).astype("u1").tobytes() + T.astype("<u2").tobytes(); print("seat", n, len(V), len(T), ao.min(), ao.mean()); bpy.ops.object.select_all(action="SELECT"); bpy.ops.object.delete()
open(OUT, "wb").write(out); print(len(out) // 1024, "KB")
