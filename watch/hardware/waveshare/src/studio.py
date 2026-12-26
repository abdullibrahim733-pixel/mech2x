"""Blender 5.3 | W1 design studio, 1 Blender unit = 1 mm."""

import bpy as b, json, math, sys
from math import pi, cos, sin
from mathutils import Vector
from pathlib import Path

root = Path(__file__).resolve().parents[1]
cad = root / "cad"
b.ops.wm.read_factory_settings(use_empty=True)
s = b.context.scene
s.unit_settings.system = "METRIC"
s.unit_settings.scale_length = 0.001
s.render.engine = "CYCLES"
s.render.use_stamp_filename = False
s.cycles.samples = 10
s.cycles.max_bounces = 4
s.cycles.use_denoising = True
s.view_settings.view_transform = "AgX"
s.view_settings.look = "AgX - Medium High Contrast"
s.render.resolution_percentage = 100
s.render.fps = 24
s.frame_start = 1
s.frame_end = 180
world = b.data.worlds.new("Frost")
world.color = (0.68, 0.71, 0.75)
s.world = world
materials = {}


def mat(name, col, metal=0, rough=0.32, glow=0):
    n = b.data.materials.new(name)
    n.use_nodes = True
    p = n.node_tree.nodes.get("Principled BSDF")
    p.inputs["Base Color"].default_value = (*col, 1)
    n.diffuse_color = (*col, 1)
    p.inputs["Metallic"].default_value = metal
    p.inputs["Roughness"].default_value = rough
    if glow:
        p.inputs["Emission Color"].default_value = (*col, 1)
        p.inputs["Emission Strength"].default_value = glow
    materials[name] = n


mat("pearl", (0.78, 0.758, 0.70), 0.14, 0.31)
mat("ivory", (0.625, 0.597, 0.537), 0.04, 0.46)
mat("flame", (1, 0.127, 0.018), 0.28, 0.26)
mat("alloy", (0.52, 0.50, 0.47), 0.77, 0.3)
mat("titanium", (0.37, 0.35, 0.32), 0.84, 0.28)
mat("dark", (0.043, 0.047, 0.05), 0.46, 0.39)
mat("black", (0.009, 0.011, 0.014), 0.22, 0.34)
mat("glass", (0.004, 0.006, 0.009), 0.4, 0.18)
mat("pcb", (0.028, 0.104, 0.087), 0.18, 0.39)
mat("gold", (0.95, 0.56, 0.13), 0.78, 0.25)
mat("light", (0.94, 0.99, 1), 0, 0.3, 0.75)
mat("halo", (0.35, 0.43, 0.44), 0.35, 0.28, 0.22)
mat("signal", (1, 0.103, 0.006), 0.06, 0.3, 0.65)
mat("floor", (0.70, 0.708, 0.72), 0, 0.72)
groups = {}


def item(obj, g, n, m):
    obj.name = n
    obj.data.materials.append(materials[m])
    obj["layer"] = g
    if g not in groups:
        c = b.data.collections.new(g.upper())
        s.collection.children.link(c)
        empty = b.data.objects.new("W1_" + g, None)
        empty.empty_display_size = 3
        c.objects.link(empty)
        groups[g] = empty
        empty["zone"] = g
    for c in list(obj.users_collection):
        c.objects.unlink(obj)
    groups[g].users_collection[0].objects.link(obj)
    obj.parent = groups[g]
    return obj


def smooth(obj):
    for p in obj.data.polygons:
        p.use_smooth = True


def box(g, n, m, loc, size, rounding=0):
    b.ops.mesh.primitive_cube_add(size=1, location=loc)
    obj = b.context.object
    obj.dimensions = size
    b.ops.object.transform_apply(location=False, rotation=False, scale=True)
    if rounding:
        r = obj.modifiers.new("Soft shoulder", "BEVEL")
        r.width = rounding
        r.segments = 5
        obj.modifiers.new("Polished surfaces", "WEIGHTED_NORMAL")
        smooth(obj)
    return item(obj, g, n, m)


def pin(g, n, m, loc, r, h, ang=0):
    b.ops.mesh.primitive_cylinder_add(
        vertices=64, radius=r, depth=h, location=loc, rotation=(0, ang, 0)
    )
    return item(b.context.object, g, n, m)


def path(g, n, m, points, r):
    data = b.data.curves.new(n, "CURVE")
    data.dimensions = "3D"
    data.bevel_depth = r
    data.bevel_resolution = 4
    data.use_fill_caps = True
    spline = data.splines.new("POLY")
    spline.points.add(len(points) - 1)
    for a, co in zip(spline.points, points):
        a.co = (*co, 1)
    return item(b.data.objects.new(n, data), g, n, m)


font = b.data.fonts.load("/usr/share/fonts/liberation/LiberationSans-Regular.ttf")


def word(g, n, m, x, y, z, size, spacing=1):
    d = b.data.curves.new(n, "FONT")
    d.font = font
    d.body = n
    d.align_x = "CENTER"
    d.align_y = "CENTER"
    d.size = size
    d.space_character = spacing
    d.extrude = 0.013
    o = item(b.data.objects.new(n, d), g, n, m)
    o.location = (x, y, z)


for g, n, m, v, t in json.loads((cad / "mesh.json").read_text()):
    data = b.data.meshes.new(n)
    data.from_pydata(v, [], t)
    data.update()
    obj = item(b.data.objects.new(n, data), g, n, m)
    smooth(obj)
# Blender-native dial, intended as a screen concept.
z = 17.435
for i in range(60):
    a = i * 2 * pi / 60
    r = 14.4
    pt = lambda d: (d * sin(a), d * cos(a) + 0.65, z)
    path(
        "dial",
        "Index %02d" % i,
        "signal" if i in (0, 1, 2) else ("light" if i % 5 == 0 else "halo"),
        [pt(r), pt(r - (1.36 if i % 5 == 0 else 0.55))],
        0.135 if i % 5 == 0 else 0.072,
    )
word("dial", "10:08", "light", 0, 1.08, z, 10.1, 0.96)
word("dial", "O R B I T", "light", 0, 18.2, z, 2.4, 1.15)
word("dial", "SAT   26", "halo", 0, 8.3, z, 2.4, 1.06)
word("dial", "W 1", "light", 0, -6.7, z, 2.1, 1.16)
for i in range(3):
    a = pi / 3 * i
    path(
        "dial",
        "Orbital glyph",
        "signal",
        [
            (
                3.3 * cos(t) * cos(a) - 1.29 * sin(t) * sin(a),
                3.3 * cos(t) * sin(a) + 1.29 * sin(t) * cos(a) - 17.4,
                z,
            )
            for t in [q * pi / 32 for q in range(65)]
        ],
        0.145,
    )
# A 22 mm strap study, release hardware and flutes modeled in Blender.
for a in [-1, 1]:
    pin("strap", "Bar", "titanium", (0, a * 28, 1), 0.8, 27, pi / 2)
    box("strap", "Band", "ivory", (0, a * 53.6, 1), (22, 54, 3.65), 1.78)
    for j in range(16):
        box(
            "strap",
            "Flute",
            "pearl",
            (0, a * (32 + j * 3), 2.76),
            (20.7, 2.45, 1.4),
            0.69,
        )
    for j in [-1, 1]:
        pin("strap", "Release", "alloy", (14.68 * j, a * 28, 1), 0.73, 0.22, pi / 2)
# Robot mounting plate / isolation stand, fasteners and short harness.
box("mount", "Bench plate", "dark", (0, 0, -7.3), (57, 66, 6), 2.95)
box("mount", "Lower skid", "titanium", (0, 0, -11.3), (52.5, 61.5, 2), 0.98)
for x in [-16, 16]:
    for y in [-19, 19]:
        pin("mount", "M3 low head", "titanium", (x, y, -1.02), 2.71, 1.56)
        pin("mount", "Hex", "black", (x, y, -0.21), 1.12, 0.065)
for j in [-1, 1]:
    for i in range(-7, 8):
        box(
            "mount",
            "Vane",
            "black",
            (24.82 * j, i * 3.2, -4.29),
            (2.7, 1.15, 0.16),
            0.07,
        )
for x, y in [(-4, 5.5), (-4, -5.5), (4, 5.5), (4, -5.5)]:
    pin("bodypcb", "Socket", "gold", (x, y, -2.09), 1, 0.075)
for tag, z0 in [("bodypcb", -2.1), ("watchpcb", 2.48)]:
    for i, m in enumerate(["flame", "black", "pearl"]):
        y = (1 - i) * 5.5
        end = -15.4 if tag == "bodypcb" else -16.5
        ps = [(-10.3, y, z0 + 0.19), (-12.6, y, z0 + 0.38), (end, y * 0.34, z0 + 0.38)]
        ps += [(end, y * 0.34, (-4.2 if tag == "bodypcb" else 3.77))]
        path(tag, "J1 " + str(i + 1), m, ps, 0.21)
    word(tag, "W1", "pearl", 0.5, 0, z0 + 0.034, 1.62, 1.18)
for j in range(-4, 5):
    box("fork", "Grip", "flame", (24.55, j * 1.5, 1.775), (0.36, 0.56, 0.85), 0.17)


# Flatten procedural details for glTF only. Save editable Blender modifiers and curves first.
def lights():
    for xyz, watts, w, h, c in [
        ((-80, -65, 130), 208000, 85, 119, (1, 0.978, 0.94)),
        ((58, 75, 85), 153000, 110, 36, (0.91, 0.964, 1)),
        ((113, -46, 24), 70500, 25, 102, (1, 0.986, 0.95)),
    ]:
        b.ops.object.light_add(type="AREA", location=xyz)
        ob = b.context.object
        ob.rotation_euler = (-ob.location).to_track_quat("-Z", "Y").to_euler()
        ob.data.energy = watts
        ob.data.shape = "RECTANGLE"
        ob.data.size = w
        ob.data.size_y = h
        ob.data.color = c
    b.ops.object.camera_add()
    s.camera = b.context.object
    s.camera.data.type = "ORTHO"


def view(center, direction, width, pix):
    cam = s.camera
    cam.location = Vector(center) + Vector(direction)
    cam.rotation_euler = (-Vector(direction)).to_track_quat("-Z", "Y").to_euler()
    cam.data.ortho_scale = width
    s.render.resolution_x, s.render.resolution_y = pix


def pose(f, x, z, p, q):
    for g, o in groups.items():
        if g in ["strap", "wrist"]:
            o.location = (-54, 0, 0)
        elif g in ["mount", "bodypcb", "dock", "tips"]:
            o.location = (54, 0, 0.49 if g == "tips" and f <= 108 else 0)
        elif g == "fork":
            o.location = (p, 0, q)
        else:
            o.location = (x, 0, z)
        o.keyframe_insert(data_path="location", frame=f)


lights()
for a in [
    (1, -54, 0, -54, 0),
    (16, -54, 0, -54, 0),
    (38, -54, 0, -10, 0),
    (58, -54, 25, -10, 0),
    (72, -30, 27, 7, 9),
    (95, 54, 25, 98, 9),
    (108, 54, 5, 98, 0),
    (117, 54, 0, 98, 0),
    (141, 54, 0, 54, 0),
    (180, 54, 0, 54, 0),
]:
    pose(*a)
for f, name in [
    (1, "WRIST"),
    (38, "UNLOCK"),
    (58, "LIFT"),
    (95, "ALIGN"),
    (117, "SEAT"),
    (141, "LOCK"),
]:
    s.timeline_markers.new(name, frame=f)
view((0, 0, 6), (43, -90, 149), 211, (1600, 1200))
s.frame_set(72)
b.ops.object.select_all(action="DESELECT")
for area in b.context.screen.areas:
    if area.type == "VIEW_3D":
        area.spaces.active.region_3d.view_distance = 182
        area.spaces.active.region_3d.view_rotation = (
            s.camera.rotation_euler.to_quaternion()
        )
        area.spaces.active.shading.color_type = "MATERIAL"
        area.spaces.active.overlay.show_overlays = False
s.render.filepath = "//W1-"
b.ops.file.pack_all()
b.context.preferences.filepaths.save_version = 0
b.ops.wm.save_as_mainfile(filepath=str(cad / "Orbit-W1.blend"), compress=True)
for o in groups.values():
    o.animation_data_clear()
for o in list(b.data.objects):
    if o.type in ("CURVE", "FONT"):
        o.select_set(True)
        b.context.view_layer.objects.active = o
b.ops.object.convert(target="MESH")
b.ops.object.select_all(action="DESELECT")
b.ops.export_scene.gltf(
    filepath=str(cad / "Orbit-W1.glb"),
    export_format="GLB",
    export_yup=True,
    export_apply=True,
    export_extras=True,
    export_animations=False,
)
b.ops.mesh.primitive_plane_add(size=4000, location=(0, 0, -12.34))
ground = b.context.object
ground.data.materials.append(materials["floor"])


def still(name, skip, positions, target, cam, width, pix, floor=-12.34):
    for g, o in groups.items():
        o.location = positions.get(g, (0, 0, 0))
        for child in o.children:
            child.hide_render = g in skip.split()
    ground.location.z = floor
    view(target, cam, width, pix)
    s.render.filepath = str(root / "docs" / (name + ".png"))
    b.ops.render.render(write_still=True)


core = "skin donor tape sled watchpcb dial".split()
jobs = (
    sys.argv[sys.argv.index("--") + 1 :]
    if "--" in sys.argv
    else ["Transfer", "Exploded", "Contact"]
)
if "Transfer" in jobs:
    still(
        "Transfer",
        "",
        {
            **{g: (-44, 0, 0) for g in ["wrist", "strap"]},
            **{g: (40, 0, 0) for g in ["dock", "bodypcb", "mount"]},
            "tips": (40, 0, 0.49),
            "fork": (64, 0, 20),
            **{g: (11, 1, 32) for g in core},
        },
        (2, 0, 9),
        (60, -109, 149),
        186,
        (1600, 1240),
    )
if "Exploded" in jobs:
    still(
        "Exploded",
        "wrist strap",
        {
            "skin": (0, 0, 73),
            "donor": (0, 0, 51),
            "dial": (0, 0, 51),
            "tape": (0, 0, 45),
            "watchpcb": (0, 0, 34),
            "sled": (0, 0, 22),
            "fork": (34, 0, 22),
            "dock": (0, 0, 11),
            "tips": (0, 0, 0.49),
            "mount": (0, 0, -10),
        },
        (3, 0, 34),
        (76, -136, 79),
        157,
        (1140, 1560),
        -22.35,
    )
if "Contact" in jobs:
    still(
        "Contact",
        "wrist strap mount skin donor dial tape sled fork dock",
        {"watchpcb": (-16, 0, 0), "tips": (16, 0, 0.49), "bodypcb": (16, 0, 0)},
        (0, 0, 0),
        (16, -88, 94),
        76,
        (1300, 670),
        -3.85,
    )
if "Wrist" in jobs:
    still(
        "Wrist",
        "dock bodypcb tips mount",
        {},
        (0, 0, 6),
        (65, -65, 125),
        102,
        (1100, 1200),
        -1.74,
    )
