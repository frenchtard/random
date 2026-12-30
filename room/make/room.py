# The room: a long concrete box with light behind the upper walls, two bright windows, tubes in the ceiling and a door.
# Blender works out how the light bounces about, and the result is stored as one picture for each surface.
import bpy, sys, math, os, numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter, zoom
FINAL = {"left": (2048, 448), "back": (1024, 768), "floor": (128, 256), "over": (1024, 128), "ceiling": (256, 512)}
OUT, SAMPLES = sys.argv[1], int(sys.argv[2]); ONLY = sys.argv[3].split(",") if len(sys.argv) > 3 else None; os.makedirs(OUT, exist_ok=True)
W, Z0, Z1, LOW, SLOT, HIGH, IN, TOP = 3.2, 3.0, -11.0, 2.45, 2.72, 4.35, 2.45, 4.8  # half width, near end, far end, heights
rng = np.random.default_rng(4)
def noise(h, w, cell):
    g = rng.random((h // cell + 3, w // cell + 3)); y, x = np.mgrid[0:h, 0:w] / cell; i, j = y.astype(int), x.astype(int); a, b = y - i, x - j; a, b = a*a*(3-2*a), b*b*(3-2*b)
    return (g[i, j]*(1-a)*(1-b) + g[i+1, j]*a*(1-b) + g[i, j+1]*(1-a)*b + g[i+1, j+1]*a*b) - 0.5
def clouds(h, w, big): return sum(noise(h, w, max(2, big >> k)) * 0.55**k for k in range(6))
def concrete(wm, hm, pw, ph, holes=True, px=150, off=0.0):  # cast in panels, with the holes the ties left
    h, w = int(hm * px), int(wm * px); y, x = np.mgrid[0:h, 0:w] / px; x = x + off
    k = 0.80 + 0.10 * clouds(h, w, 128) + 0.05 * noise(h, w, 3); px_, py_ = np.floor(x / pw).astype(int), np.floor(y / ph).astype(int); tone = np.sin(px_ * 12.9 + py_ * 78.2) * 43758.5; k += 0.05 * ((tone - np.floor(tone)) - 0.5)
    fx, fy = np.minimum(x % pw, pw - x % pw), np.minimum(y % ph, ph - y % ph); joint = np.minimum(fx, fy); k *= 1 - 0.62 * np.exp(-(joint / 0.008) ** 2)
    k -= 0.06 * np.clip(noise(h, w, 40), 0, 1) * np.exp(-((y % ph) / 0.3))
    if holes:
        for cx in (0.2, 0.8):
            for cy in (0.25, 0.75): d = np.hypot((x % pw) - cx * pw, (y % ph) - cy * ph); k *= 1 - 0.75 * (d < 0.02) - 0.18 * np.exp(-((d - 0.02) / 0.02) ** 2)
    return k
def image(name, k, tint):
    a = np.clip(k, 0, 1)[..., None] * np.array(tint); im = bpy.data.images.new(name, a.shape[1], a.shape[0], float_buffer=True); im.colorspace_settings.name = "Non-Color"; px = np.ones((*a.shape[:2], 4), np.float32); px[..., :3] = a ** 2.2; im.pixels.foreach_set(px.ravel()); return im
bpy.ops.wm.read_factory_settings(use_empty=True); sc = bpy.context.scene; sc.render.engine = "CYCLES"; sc.cycles.device = "CPU"; sc.cycles.samples = SAMPLES; sc.cycles.max_bounces = 8; sc.cycles.diffuse_bounces = 7; sc.cycles.use_denoising = False
sc.world = bpy.data.worlds.new("w"); sc.world.use_nodes = True; sc.world.node_tree.nodes["Background"].inputs[1].default_value = 0
def matter(name, im=None, colour=(0.8, 0.8, 0.8), glow=None):
    m = bpy.data.materials.new(name); m.use_nodes = True; n, l = m.node_tree.nodes, m.node_tree.links; b = n["Principled BSDF"]; b.inputs["Roughness"].default_value = 0.9; b.inputs["Specular IOR Level"].default_value = 0; b.inputs["Base Color"].default_value = (*colour, 1)
    if im: t = n.new("ShaderNodeTexImage"); t.image = im; l.new(t.outputs[0], b.inputs["Base Color"])
    if glow: b.inputs["Emission Color"].default_value = (*glow[:3], 1); b.inputs["Emission Strength"].default_value = glow[3]; b.inputs["Base Color"].default_value = (0, 0, 0, 1)
    return m
def quad(name, corners, mat):  # corners: bottom left, bottom right, top right, top left, as seen from inside. (x, y up, z towards us)
    me = bpy.data.meshes.new(name); me.from_pydata([(x, -z, y) for x, y, z in corners], [], [(0, 1, 2, 3)]); uv = me.uv_layers.new(); [setattr(uv.data[i], "uv", c) for i, c in enumerate([(0, 0), (1, 0), (1, 1), (0, 1)])]; o = bpy.data.objects.new(name, me); sc.collection.objects.link(o); me.materials.append(mat); return o
COOL, PANEL, FLOOR = (0.93, 0.955, 1.0), (0.70, 0.775, 0.85), (0.50, 0.56, 0.64); L = Z0 - Z1
big = lambda wm, hm, seed: 0.86 + 0.12 * clouds(int(hm * 100), int(wm * 100), 100) + 0.03 * noise(int(hm * 100), int(wm * 100), 2)
S = {}
UP = SLOT + 0.35; wall = image("left", concrete(L, UP, 1.4, LOW / 2 + 1e-6), COOL)
S["left"] = quad("left", [(-W, 0, Z0), (-W, 0, Z1), (-W, UP, Z1), (-W, UP, Z0)], matter("left", wall))
quad("right", [(W, 0, Z1), (W, 0, Z0), (W, UP, Z0), (W, UP, Z1)], matter("right", wall))
S["back"] = quad("back", [(-W, 0, Z1), (W, 0, Z1), (W, TOP, Z1), (-W, TOP, Z1)], matter("back", image("back", concrete(2 * W, TOP, 1.6, TOP / 4 + 1e-6, off=0.0), COOL)))
quad("front", [(W, 0, Z0), (-W, 0, Z0), (-W, TOP, Z0), (W, TOP, Z0)], matter("front", colour=(0.72, 0.75, 0.8)))
S["floor"] = quad("floor", [(-W, 0, Z0), (W, 0, Z0), (W, 0, Z1), (-W, 0, Z1)], matter("floor", colour=tuple(c ** 2.2 for c in FLOOR)))
for s, nm in ((-1, "over"), (1, "over2")):  # the heavy panels hanging in front of the light, leaning in a little
    c = [(s * (IN + 0.12), SLOT, Z0), (s * (IN + 0.12), SLOT, Z1), (s * (IN - 0.05), HIGH, Z1), (s * (IN - 0.05), HIGH, Z0)]; c = c if s < 0 else [c[1], c[0], c[3], c[2]]; S[nm] = quad(nm, c, matter(nm, image(nm, big(L, HIGH - SLOT, 1), PANEL)))
    quad(nm + "lip", [(s * W, SLOT + 0.35, Z0), (s * W, SLOT + 0.35, Z1), (s * (IN + 0.12), SLOT + 0.35, Z1), (s * (IN + 0.12), SLOT + 0.35, Z0)], matter(nm + "g", glow=(0.93, 0.97, 1, 5.2)))
    quad(nm + "slot", [(s * (W - 0.02), HIGH + 0.38, Z0), (s * (W - 0.02), HIGH + 0.38, Z1), (s * (IN - 0.05), HIGH + 0.38, Z1), (s * (IN - 0.05), HIGH + 0.38, Z0)], matter(nm + "s", glow=(0.95, 0.98, 1, 7)))
    z = -5.0; quad(nm + "win", [(s * (W - 0.004), 1.28, z), (s * (W - 0.004), 1.28, z - 1.5), (s * (W - 0.004), 2.02, z - 1.5), (s * (W - 0.004), 2.02, z)], matter(nm + "w", glow=(1, 1, 1, 6)))
S["ceiling"] = quad("ceiling", [(-W, TOP, Z1), (W, TOP, Z1), (W, TOP, Z0), (-W, TOP, Z0)], matter("ceiling", image("ceiling", big(2 * W, L, 2) * 0.93, PANEL)))
beam = matter("beam", colour=(0.30, 0.34, 0.39)); tube = matter("tube", glow=(1, 0.985, 0.95, 26))
def box(x, y, z, sx, sy, sz, m): bpy.ops.mesh.primitive_cube_add(size=1, location=(x, -z, y)); o = bpy.context.object; o.scale = (sx, sz, sy); o.data.materials.append(m)
for i in range(7): box(0, 4.62, 1.6 - i * 2, 2 * IN, 0.3, 0.12, beam)
for x in (-0.95, 0.95):
    for i in range(6): box(x, 4.42, 0.6 - i * 2, 0.05, 0.05, 1.2, tube)
door = matter("door", colour=(0.42, 0.47, 0.53)); jamb = matter("jamb", glow=(0.95, 0.98, 1, 4))
box(0, 1.06, Z1 + 0.03, 0.96, 2.12, 0.05, door); [box(s * 0.56, 1.08, Z1 + 0.02, 0.1, 2.16, 0.03, jamb) for s in (-1, 1)]
SIZE = {"left": (448, 98), "back": (160, 120), "floor": (64, 140), "over": (280, 34), "ceiling": (128, 280)} # the light changes slowly, so it can be small
if ONLY and ONLY[0] == "view":
    cam = bpy.data.objects.new("c", bpy.data.cameras.new("c")); sc.collection.objects.link(cam); sc.camera = cam; cam.data.lens_unit = "FOV"; cam.data.angle = math.radians(88); cam.location = (0, -2.6, 1.7); cam.rotation_euler = (math.radians(90), 0, 0); sc.render.resolution_x, sc.render.resolution_y = 960, 540; sc.view_settings.view_transform = "Standard"; sc.cycles.use_denoising = True; sc.render.filepath = OUT + "/view.png"; bpy.ops.render.render(write_still=True); sys.exit()
for n, (w, h) in SIZE.items():
    if ONLY and n not in ONLY: continue
    o = S[n]; im = bpy.data.images.new("bake_" + n, w, h, float_buffer=True); nd = o.data.materials[0].node_tree.nodes; t = nd.new("ShaderNodeTexImage"); t.image = im; nd.active = t
    bpy.ops.object.select_all(action="DESELECT"); o.select_set(True); bpy.context.view_layer.objects.active = o; bpy.ops.object.bake(type="DIFFUSE", pass_filter={"DIRECT", "INDIRECT"}, margin=2, use_clear=True)
    a = np.empty(w * h * 4, np.float32); im.pixels.foreach_get(a); light = a.reshape(h, w, 4)[..., :3]; light = np.stack([gaussian_filter(light[..., i], 0.9, mode="nearest") for i in range(3)], -1)
    skin = bpy.data.images.get(n); W2, H2 = FINAL[n]
    up = np.stack([zoom(light[..., i], (H2 / h, W2 / w), order=1, mode="nearest", grid_mode=True) for i in range(3)], -1)
    if skin: b = np.empty(skin.size[0] * skin.size[1] * 4, np.float32); skin.pixels.foreach_get(b); b = b.reshape(skin.size[1], skin.size[0], 4)[..., :3] ** (1 / 2.2); b = np.stack([np.asarray(Image.fromarray(b[..., i]).resize((W2, H2), Image.LANCZOS)) for i in range(3)], -1); up = up * np.clip(b, 0, 1) ** 2.2
    else: up = up * np.array(FLOOR) ** 2.2
    up = np.where(up > 0.7, 0.7 + 0.3 * (1 - np.exp(-(up - 0.7) / 0.3)), up) # bright parts roll off instead of clipping
    Image.fromarray((np.clip(up, 0, 1) ** (1 / 2.2) * 255 + 0.5).astype(np.uint8)[::-1]).save(f"{OUT}/{n}.webp", quality=84, method=6); print("baked", n, light.mean(), flush=True)
