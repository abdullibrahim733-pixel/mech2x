"""Original industrial design study. blender -b -t 4 -P watch/hardware/render.py -- watch band back arm dog rover scout meter
Units in mm. Presentation geometry only, not manufacturing dimensions."""

import bpy as b, math, sys
from mathutils import Vector
from math import pi, cos, sin, radians
from pathlib import Path

dest = Path(__file__).resolve().parents[1] / "console" / "public"
b.ops.wm.read_factory_settings(use_empty=True)
scene = b.context.scene
scene.unit_settings.system = "METRIC"
scene.unit_settings.scale_length = 0.001
scene.render.engine = "CYCLES"
scene.cycles.samples = 12
scene.cycles.max_bounces = 4
scene.cycles.use_denoising = True
scene.render.film_transparent = True
scene.view_settings.view_transform = "AgX"
scene.view_settings.look = "AgX - Medium High Contrast"
world = b.data.worlds.new("Studio")
world.color = (0.48, 0.48, 0.48)
scene.world = world


def mat(name, col, metal=0, rough=0.34, grain=0):
    m = b.data.materials.new(name)
    m.use_nodes = True
    nodes = m.node_tree.nodes
    p = nodes.get("Principled BSDF")
    p.inputs["Base Color"].default_value = (*col, 1)
    p.inputs["Metallic"].default_value = metal
    p.inputs["Roughness"].default_value = rough
    if grain:
        tex = nodes.new("ShaderNodeTexNoise")
        tex.inputs["Scale"].default_value = 580
        tex.inputs["Detail"].default_value = 2
        bump = nodes.new("ShaderNodeBump")
        bump.inputs["Strength"].default_value = grain
        bump.inputs["Distance"].default_value = 0.07
        m.node_tree.links.new(tex.outputs["Fac"], bump.inputs["Height"])
        m.node_tree.links.new(bump.outputs["Normal"], p.inputs["Normal"])
    return m


alloy = mat("Titanium", (0.61, 0.585, 0.55), 0.84, 0.31, 0.26)
edge = mat("Diamond cut", (0.72, 0.71, 0.685), 1, 0.17)
silver = mat("Pearl", (0.75, 0.74, 0.71), 0.45, 0.31, 0.12)
rim = mat("Gunmetal", (0.12, 0.11, 0.103), 0.9, 0.25)
dark = mat("Polymer", (0.021, 0.023, 0.025), 0.22, 0.42)
gap = mat("Gasket", (0.001, 0.001, 0.001), 0, 0.7)
glass = mat("Glass", (0.002, 0.002, 0.003), 0.6, 0.15)
ceramic = mat("Ceramic", (0.82, 0.806, 0.75), 0.15, 0.29, 0.12)
orange = mat("Tangerine", (0.98, 0.125, 0.008), 0.35, 0.34)
strap = mat("Silicone", (0.61, 0.585, 0.527), 0.07, 0.54, 0.19)
gold = mat("Contact", (0.86, 0.47, 0.08), 0.88, 0.22)


def mesh(name, verts, faces, m, pos, bevel=0):
    data = b.data.meshes.new(name)
    data.from_pydata(verts, [], faces)
    o = b.data.objects.new(name, data)
    scene.collection.objects.link(o)
    o.location = pos
    return finish(o, m, bevel)


def finish(o, m, bevel):
    o.data.materials.append(m)
    for f in o.data.polygons:
        f.use_smooth = True
    if bevel:
        mod = o.modifiers.new("Fillet", "BEVEL")
        mod.segments = 6
        mod.width = bevel
        mod.harden_normals = True
    o.modifiers.new("Normals", "WEIGHTED_NORMAL")
    return o


def plate(w, h, d, r, z, m, e=0.05, x=0, y=0):
    a = []
    for i, (dx, dy) in enumerate([(1, 1), (-1, 1), (-1, -1), (1, -1)]):
        for j in range(25):
            t = (i + j / 24) * pi / 2
            a.append((dx * (w / 2 - r) + r * cos(t), dy * (h / 2 - r) + r * sin(t)))
    n = len(a)
    verts = [(px, py, k * d / 2) for k in [-1, 1] for px, py in a]
    faces = [(i, (i + 1) % n, (i + 1) % n + n, i + n) for i in range(n)]
    return mesh(
        "Shell",
        verts,
        faces + [tuple(reversed(range(n))), tuple(range(n, n * 2))],
        m,
        (x, y, z),
        e,
    )


def box(pos, dims, m, e=0.1, angle=0):
    b.ops.mesh.primitive_cube_add(size=1, location=pos)
    o = b.context.object
    o.dimensions = dims
    b.ops.object.transform_apply(location=False, rotation=False, scale=True)
    o.rotation_euler.y = radians(angle)
    return finish(o, m, e)


def cyl(pos, r, h, m, e=0.08, axis=2, n=80):
    rot = [(0, pi / 2, 0), (pi / 2, 0, 0), (0, 0, 0)][axis]
    b.ops.mesh.primitive_cylinder_add(
        vertices=n, radius=r, depth=h, location=pos, rotation=rot
    )
    return finish(b.context.object, m, e)


def watch():
    plate(42.8, 51, 9.8, 12.5, 0, alloy, 2.65)
    plate(42.65, 50.85, 1.65, 12.45, 3.72, edge, 0.74)
    plate(42.44, 50.64, 1.7, 12.35, 3.92, silver, 0.77)
    plate(41.5, 49.7, 1.18, 11.85, 4.4, rim, 0.54)
    plate(41.17, 49.37, 1.1, 11.68, 4.57, edge, 0.48)
    plate(40.9, 49.1, 1, 11.54, 4.72, gap, 0.43)
    plate(40.6, 48.8, 2.16, 11.4, 4.88, glass, 1.03)
    # Recessed, grooved crown and long side key
    box((20.85, 7, 0), (2, 12, 6.1), alloy, 0.96)
    for x, r, d, m, e in [
        (21.8, 4.25, 0.55, rim, 0.15),
        (22.1, 3.91, 0.52, dark, 0.1),
        (22.45, 4.13, 0.48, edge, 0.1),
        (23.1, 4.14, 1.05, alloy, 0.16),
        (23.86, 4.02, 0.5, orange, 0.09),
        (24.18, 3.91, 0.36, alloy, 0.14),
    ]:
        cyl((x, 7, 0), r, d, m, e, 0)
    for i in range(72):
        t = 2 * pi * i / 72
        cyl((23.05, 7 + 4.12 * cos(t), 4.12 * sin(t)), 0.109, 1.02, silver, 0.04, 0, 10)
    for x, width, h, m in [(21.23, 1.52, 10.2, rim), (21.65, 1.3, 9.8, alloy)]:
        box((x, -7.1, 0), (width, h, 3.45), m, 0.6)
    box((-21.22, 2, 0), (1.25, 11.35, 3.78), rim, 0.57)
    box((-21.57, 2, 0), (1.58, 10.94, 3.3), orange, 0.73)
    plate(38, 46, 1.7, 10, -4.78, rim, 0.69)
    plate(37, 45, 1.75, 9.5, -4.99, dark, 0.75)
    for r, z, m in [
        (14, -5.91, edge),
        (13.6, -6, glass),
        (11.55, -6.07, rim),
        (11.3, -6.15, glass),
        (6.78, -6.21, alloy),
        (6.46, -6.28, dark),
        (3, -6.33, rim),
    ]:
        cyl((0, 0, z), r, 0.21, m, 0.07)
    for i in range(8):
        t = i * 2 * pi / 8
        cyl((8.95 * cos(t), 8.95 * sin(t), -6.24), 1.3, 0.18, gap)
        cyl((8.95 * cos(t), 8.95 * sin(t), -6.37), 1.04, 0.18, gold)
    for i in [-1, 1]:
        for j in [-1, 1]:
            cyl((13 * i, 17 * j, -5.88), 1.12, 0.19, gap)
            cyl((13 * i, 17 * j, -6), 0.95, 0.19, alloy)
            cyl((13 * i, 17 * j, -6.14), 0.52, 0.19, rim, 0.03, n=6)


def band():
    for s in [-1, 1]:
        plate(27, 31, 4.5, 3, 0.1, strap, 1.54, y=s * 36.5)
        for k in range(24):
            box((0, s * (24.15 + k * 1.11), 2.19), (25.12, 0.985, 0.92), strap, 0.446)
        plate(29.6, 7, 4.6, 3.4, 0.13, strap, 1.4, y=s * 23.56)
        plate(29, 4.35, 4.55, 2.15, 0.48, alloy, 1.25, y=s * 23.69)


def link(a, c, w, d, m):
    v = Vector(c) - Vector(a)
    box(
        (Vector(c) + Vector(a)) * 0.5,
        (w, d, v.length),
        m,
        min(w, d) * 0.34,
        math.degrees(math.atan2(v.x, v.z)),
    )


def joint(x, z, r, d, y=0):
    for rr, dd, m in [
        (1, 1, dark),
        (0.93, 1.1, silver),
        (0.81, 1.14, ceramic),
        (0.64, 1.18, rim),
        (0.59, 1.21, dark),
        (0.27, 1.26, orange),
    ]:
        cyl((x, y, z), rr * r, d * dd, m, 0.22, 1)


def arm():
    for z, r, h, m in [
        (1, 10, 2, dark),
        (2.6, 9.5, 1.4, silver),
        (3.6, 8, 0.7, orange),
        (5, 8.4, 2.4, ceramic),
        (6.8, 6.6, 2.3, rim),
    ]:
        cyl((-7, 0, z), r, h, m, 0.36)
    link((-7, 0, 10), (-16, 0, 27), 8, 7, ceramic)
    link((-7, -3.45, 10), (-16, -3.45, 27), 3, 0.43, silver)
    link((-16, 0, 27), (6, 0, 35), 7.1, 6.5, ceramic)
    link((-16, -3.25, 27), (6, -3.25, 35), 2, 0.55, alloy)
    link((6, 0, 35), (14, 0, 25), 5.25, 5, ceramic)
    for x, z, r, d in [
        (-7, 10, 5.7, 8),
        (-16, 27, 5.45, 8),
        (6, 35, 4.55, 7),
        (14, 25, 3.66, 5.9),
    ]:
        joint(x, z, r, d)
    for z, r, h, m in [
        (21.6, 2.85, 2.85, dark),
        (20.5, 3, 0.8, orange),
        (19.45, 3.2, 1.6, silver),
    ]:
        cyl((14, 0, z), r, h, m, 0.17)
    for s in [-1, 1]:
        link((14 + s * 1.6, 0, 19), (14 + s * 4.1, 0, 15), 1.75, 2.35, dark)
        link((14 + s * 4.1, 0, 15.4), (14 + s * 2.2, 0, 11.9), 1.44, 2, dark)


def rover(dog=False, scout=False):
    h = 23 if dog else 11
    box((0, 0, h), (32, 14, 9), ceramic, 3.9)
    box((0, 0, h - 2), (30, 15, 4), dark, 1.9)
    box((14, 0, h + 1), (6, 13, 6), rim, 2)
    for s in [-1, 1]:
        cyl((17, s * 3, h + 1), 1.32, 0.76, orange, 0.24, 0)
        for j in [-1, 1]:
            x = j * 10
            y = s * 8.2
            if dog:
                link((x, y, h), (x - 5, y, 12), 4, 4, alloy)
                link((x - 5, y, 12), (x + 1, y, 2), 2.8, 2.6, dark)
                joint(x - 5, 12, 2.6, 4.4, y)
                joint(x, h, 3.5, 4, y)
                box((x + 1, y, 1.42), (5, 3, 2.8), rim, 1.3)
            else:
                cyl((x, y, 6), 6, 5.5, dark, 0.85, 1)
                joint(x, 6, 4.25, 5.75, y)
    if scout or dog:
        x = 14 if dog else 2
        cyl((x, 0, h + 7), 2.7, 9, rim)
        box((x, 0, h + 12), (8, 15, 7), ceramic, 2.3)
        box((x + 3, 0, h + 12), (3.5, 13.8, 5.9), dark, 1.6)
        for s in [-1, 1]:
            cyl((x + 4.7, s * 3.25, h + 12), 1.43, 1, orange, 0.28, 0)
    else:
        box((0, 0, 16), (18, 12, 7), rim, 3.46)
        cyl((0, 0, 20), 3, 2, orange)


def meter():
    box((0, 0, 18), (24, 12, 36), ceramic, 4)
    box((0, -5, 24), (20, 4, 15), dark, 1.97)
    for i in range(6):
        box(
            (i * 2.5 - 6.25, -7.05, 20 + i * 0.73),
            (1.23, 0.55, 2 + i * 1.4),
            silver,
            0.25,
        )
    joint(0, 9, 6, 4, -6)
    for x in [-6, 6]:
        cyl((x, 0, 36), 2.4, 3, dark)


def studio(side):
    def light(pos, power, w, h, col):
        b.ops.object.light_add(type="AREA", location=pos)
        obj = b.context.object
        obj.rotation_euler = (
            (Vector((0, 0, 0)) - obj.location).to_track_quat("-Z", "Y").to_euler()
        )
        obj.data.shape = "RECTANGLE"
        obj.data.energy = power
        obj.data.size = w
        obj.data.size_y = h
        obj.data.color = col

    light((-46, 36, 53), 48000, 46, 52, (1, 0.983, 0.945))
    light((42, -20, 36), 18500, 13, 63, (0.91, 0.95, 1))
    light((-35, -40, 2), 11200, 25, 7, (1, 0.95, 0.87))
    light((23, 65, -28), 50000, 28, 65, (1, 0.99, 0.94))
    b.ops.object.camera_add()
    cam = b.context.object
    scene.camera = cam
    cam.data.type = "ORTHO"
    scene.render.resolution_x = 1040 if side else 600
    scene.render.resolution_y = (1720 if side == "band" else 1120) if side else 600
    if side:
        cam.location = (0, 0, -105 if side == "back" else 105)
        cam.data.ortho_scale = scene.render.resolution_y / 20
        if side == "back":
            cam.rotation_euler.y = pi
    else:
        center = Vector(
            (
                0,
                0,
                19
                if item in ("arm", "dog", "meter")
                else (14 if item == "scout" else 10),
            )
        )
        cam.location = Vector((60, -118, 63)) + center
        cam.rotation_euler = (center - cam.location).to_track_quat("-Z", "Y").to_euler()
        cam.data.ortho_scale = 49


for item in sys.argv[sys.argv.index("--") + 1 :]:
    b.ops.object.select_all(action="SELECT")
    b.ops.object.delete()
    side = item if item in ("watch", "band", "back") else None
    {
        "watch": watch,
        "back": watch,
        "band": band,
        "arm": arm,
        "dog": lambda: rover(dog=True),
        "rover": rover,
        "scout": lambda: rover(scout=True),
        "meter": meter,
    }[item]()
    studio(side)
    scene.render.filepath = str(dest / (item + ".png"))
    b.ops.render.render(write_still=True)
