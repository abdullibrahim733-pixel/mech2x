"""Regenerate STEP, DXF, print-test meshes, and the exact viewer geometry."""

from design import *
import cadquery as cq
import json


def slab(w, h, t, z, r=0, x=0, y=0, edge=0):
    p = cq.Workplane("XY", origin=(x, y, z)).box(w, h, t, centered=(True, True, False))
    if r:
        p = p.edges("|Z").fillet(r)
    if edge:
        p = p.edges("not |Z").fillet(edge)
    return p.val()


def disk(x, y, r, z, h):
    return cq.Solid.makeCylinder(r, h, cq.Vector(x, y, z))


def ring(w, h, t, z, r, wall):
    return slab(w, h, t, z, r).cut(
        slab(w - 2 * wall, h - 2 * wall, t + 2, z - 1, r - wall)
    )


def group(parts):
    return cq.Compound.makeCompound(parts)


def key():
    return slab(2.1, 4.5, 5.1, -0.25, 0.4, -19.95, 8)


def groove():
    return group([slab(56, 2.3, 1.65, 1.5, 0, 0, s * 23.05) for s in [-1, 1]])


def pocket():
    return slab(40.7, 48.7, 7, 0, 10.35)


def carrier(robot):
    z = -3.5 if robot else -1.6
    outer = slab(44.8, 52.8, 4.2 - z, z, 12.4, edge=0.4)
    tray = (
        outer.cut(pocket())
        .cut(groove())
        .fuse(slab(1.4, 3.8, 4.1, -0.1, 0.28, -19.98, 8))
    )
    if robot:
        tray = tray.cut(slab(22.4, 22.4, 1.2, -3.8, 2.2))
        for i, net, x, y in CONTACTS[:5]:
            tray = tray.cut(disk(x, y, 1.1, -4, 5))
        for _, x, y in channels():
            tray = tray.cut(disk(x, y, 1.5, -4, 6)).cut(disk(x, y, 2.55, -1.65, 3))
    else:
        for s in (-1, 1):
            for a in (-1, 1):
                lug = slab(3.2, 8.1, 5.25, -1.4, 1.55, a * 12.9, s * 27.6, 0.4)
                bore = cq.Solid.makeCylinder(
                    1, 6, cq.Vector(a * 12.9 - 3, s * 29.15, 1.1), cq.Vector(1, 0, 0)
                )
                tray = tray.fuse(lug.cut(bore))
        tray = (
            tray.cut(pocket())
            .cut(groove())
            .fuse(slab(1.4, 3.8, 4.1, -0.1, 0.28, -19.98, 8))
        )
    return tray.clean()


# A rigid U-shaped retainer. Bench-only sliding fit, no safety detent yet.
def fork():
    out = slab(2.3, 48.6, 1.05, 1.8, 1, 23.8, 0, 0.14)
    for s in (-1, 1):
        out = out.fuse(slab(43, 1.7, 1.05, 1.8, 0.6, 1.8, s * 23.05, 0.12))
    return out.clean()


def shell():
    s = slab(40, 48, 11.6, 1.5, 10, edge=0.5).cut(slab(36, 42, 13, 1, 8))
    s = s.cut(groove()).cut(key())
    s = s.cut(slab(4, 10, 3.75, 7.65, 0, 19, -7.6))
    s = s.cut(slab(4, 5, 2.3, 7.8, 0, 19, 8))
    for i in range(7):
        s = s.cut(
            cq.Solid.makeCylinder(
                0.46, 5, cq.Vector(16, 3.9 + i * 1.35, 11.85), cq.Vector(1, 0, 0)
            )
        )
    s = s.cut(
        cq.Solid.makeCylinder(0.55, 4, cq.Vector(-21, -9.1, 8.6), cq.Vector(1, 0, 0))
    )
    return s


rear = (
    slab(40, 48, 1.5, 0, 10, edge=0.28)
    .cut(key())
    .cut(slab(19.35, 19.35, 3, -0.5, 2.15))
)
rear = rear.cut(slab(8.9, 6, 1.3, 0.55, 0, 13.7, 0))
# Slot ends inside the rear cover. The contact PCB and flex are bonded separately.
core = slab(40, 48, 13.9, 0, 10, edge=0.55).cut(groove()).cut(key())
frame = shell().cut(ring(39.9, 47.9, 0.23, 12.87, 9.95, 0.72))
clip = fork()
wrist = carrier(False)
robot = carrier(True)
pcb = slab(35, 41, 1, 6.9, 7.5)
land = slab(19, 19, 0.76, 0.04, 2)
spring = slab(22, 22, 1, -3.6, 2)
parts = []


def add(layer, name, material, item):
    if isinstance(item, list):
        item = group(item)
    assert item.isValid(), name
    parts.append((layer, name, material, item))


def pack(layer, name, col, items):
    add(layer, name, col, items)


add("lens", "Cover glass", "glass", slab(39, 47, 0.8, 13.1, 9.5, edge=0.38))
add("lens", "Bond perimeter", "rubber", ring(35.2, 41.2, 0.2, 12.9, 7.8, 0.8))
add(
    "display",
    "CO5300 touch AMOLED",
    "panel",
    slab(30.6, 37.99, 0.78, 12.12, 5.4, edge=0.15),
)
add("display", "Optical adhesive", "smoke", slab(30.5, 37.85, 0.2, 12.9, 5.35))
add("display", "FPC tail", "flex", slab(13, 1.34, 0.14, 11.96, 0, 0, -19.66))
add("display", "FPC return", "flex", slab(13, 0.14, 2.91, 9.19, 0, 0, -20.4))
add("display", "FPC foot", "flex", slab(13, 2.9, 0.1, 9.19, 0, 0, -18.88))
add(
    "display",
    "FPC traces",
    "gold",
    [slab(0.12, 1.23, 0.017, 12.10, 0, i * 0.46, -19.68) for i in range(-12, 13)],
)
add("frame", "Midcase", "titanium", frame)
add("frame", "Inner lip", "chrome", ring(39.9, 47.9, 0.23, 12.87, 9.95, 0.72))
add("frame", "Action key", "orange", slab(3.5, 4.65, 1.98, 7.97, 0.8, 19.23, 8, 0.4))
add("frame", "Key cap", "anodized", slab(0.22, 3.5, 1.15, 8.4, 0.09, 21.09, 8))
add(
    "frame",
    "Board shelf",
    "rubber",
    slab(35.95, 41.95, 0.48, 6.42, 7.99).cut(slab(32.8, 38.8, 1, 6.25, 6.4)),
)
add("board", "FR4 motherboard", "board", pcb)
for ref, name, x, y, w, h, t in PARTS:
    if ref == "U1":
        add("board", ref + " module", "module", slab(w, h, 0.75, 7.9, 0.3, x, y))
        add(
            "board",
            "RF shield",
            "steel",
            slab(16.2, 15.8, 2.62, 8.65, 1.15, x, y - 1.04, 0.32),
        )
        add("board", "RF connector", "gold", disk(-13.25, 13.25, 1, 8.65, 1.3))
        add(
            "board",
            "Castellations",
            "gold",
            [
                slab(0.74, 0.64, 0.64, 8.02, 0, x + s * 9.37, 13.9 - i * 1.27)
                for s in (-1, 1)
                for i in range(15)
            ]
            + [
                slab(0.69, 0.75, 0.65, 8.02, 0, x - 5.715 + i * 1.27, y - 9.975)
                for i in range(10)
            ],
        )
    elif ref == "SP1":
        add("board", ref + " acoustic cup", "rubber", slab(w, h, t, 7.9, 2, x, y, 0.38))
        add("board", "Speaker frame", "chrome", slab(7, 13, 0.14, 11, 1.6, x, y))
        add(
            "board",
            "Speaker diaphragm",
            "anodized",
            slab(6.45, 12.35, 0.17, 11.14, 1.42, x, y),
        )
        add(
            "board",
            "Speaker grille",
            "carbon",
            [slab(5.4, 0.42, 0.1, 11.31, 0.2, x, y + 0.98 * i) for i in range(-5, 6)],
        )
    elif ref == "J1":
        usb = slab(w, h, t, 7.9, 0.4, x, y, 0.26).cut(
            slab(w, 8, 2.35, 8.32, 0, x + 1, y)
        )
        add("board", ref + " USB-C", "steel", usb)
        add("board", "USB tongue", "carbon", slab(6, 6.6, 0.52, 9.24, 0.2, 14.22, y))
    elif ref == "ANT1":
        add("board", ref + " antenna zone", "carbon", slab(w, h, t, 7.9, 0.4, x, y))
        add(
            "board",
            "Antenna marker",
            "gold",
            [slab(18, 0.12, 0.02, 8.25, 0, x, y + u) for u in [-0.65, 0.65]],
        )
    elif ref.startswith("J"):
        add("board", ref + " " + name, "milk", slab(w, h, t, 7.9, 0.25, x, y, 0.08))
        add(
            "board",
            ref + " contacts",
            "gold",
            [
                slab(0.19, h * 0.8, 0.035, 7.9 + t, 0, x + i * 0.5, y)
                for i in range(-int(w * 0.85), int(w * 0.85) + 1)
            ],
        )
    else:
        add(
            "board",
            ref + " " + name,
            "anodized" if ref[0] in "LMY" else "carbon",
            slab(w, h, t, 7.9, 0.16, x, y, 0.07),
        )
        if ref.startswith("U"):
            add(
                "board",
                ref + " pins",
                "steel",
                [
                    slab(
                        0.45, 0.23, 0.24, 7.93, 0, x + a * (w + 0.45) / 2, y + v * 0.53
                    )
                    for a in (-1, 1)
                    for v in range(-2, 3)
                ],
            )
            add(
                "board",
                ref + " mark",
                "milk",
                disk(x - w * 0.31, y + h * 0.32, 0.125, 7.9 + t, 0.012),
            )
add(
    "board",
    "Test pads",
    "gold",
    [
        disk(x, y, 0.41, 7.901, 0.03)
        for x, y in [(-12 + i * 1.42, -13.55) for i in range(4)]
        + [(4.17, 1 + i * 1.34) for i in range(11)]
        + [(-16, 11 - i * 1.42) for i in range(9)]
    ],
)
add(
    "board",
    "Decouplers",
    "sand",
    [
        slab(0.65, 1.2, 0.5, 7.9, 0.05, x, y)
        for x, y in [(x, -6.3) for x in range(-14, 2, 2)]
        + [(x, -11.88) for x in range(-14, -7, 2)]
        + [(5.6, y) for y in range(2, 14, 2)]
    ],
)
add(
    "board",
    "Edge plating",
    "gold",
    [slab(0.35, 1.1, 0.032, 7.91, 0, x, -19.78) for x in range(-7, 8)],
)
add("cell", "Insulation", "rubber", slab(25, 31, 0.25, 6.17, 2.4, -2, 0))
add(
    "cell",
    "Protected pouch",
    "foil",
    slab(23, 29, 4.1, 2, 1.8, -2, 0, 0.62).cut(
        slab(21, 3.4, 4.16, 1.97, 0.84, -2, -12.57, 0.5)
    ),
)
add("cell", "Cell tape", "flex", slab(21, 3.4, 4.16, 1.97, 0.84, -2, -12.57, 0.5))
add("cell", "Cell label", "milk", slab(19.6, 20, 0.034, 6.1, 1, -2, 1.43))
add("cell", "Protection board", "module", slab(16, 2.5, 2.2, 3, 0.3, -2, -15.9))
add("cell", "NTC harness", "orange", slab(3, 2.5, 0.45, 3.4, 0.3, -11.5, -15.95))
add("rear", "Keyed floor", "steel", rear)
add("rear", "Contact flex tail", "flex", slab(10.9, 5.5, 0.16, 0.8, 0.25, 12.05, 0))
add("rear", "Dock riser", "flex", slab(0.2, 5.5, 5.72, 0.64, 0, 17.6, 0))
add("rear", "Land board", "carbon", land)
add("rear", "Insulating backer", "rubber", slab(20.6, 20.6, 0.25, 1.52, 2.4))
for i, n, x, y in CONTACTS:
    add("rear", str(i) + " " + n, "gold", disk(x, y, 1.25, 0, 0.04))
add("rear", "Rear index", "orange", disk(0, 9, 0.32, 0, 0.04))
add("wrist", "Strap carrier", "ceramic", wrist)
add("fork", "Wrist fork", "orange", clip)
add("robot", "Robot carrier", "steel", robot)
add("robot", "Spring PCB", "board", spring)
for i, n, x, y in CONTACTS[:5]:
    add("robot", "Barrel " + str(i), "gold", disk(x, y, 0.78, -2.60, 1.92))
    add("robot", "Tip " + str(i), "gold", disk(x, y, 0.49, -0.68, 0.68))
add("robotFork", "Robot fork", "orange", clip)


def volume(a, b):
    return sum(x.Volume() for x in a.intersect(b).Solids())


checks = {}
for tag, tray in [("robot", robot), ("wrist", wrist)]:
    checks[tag + " to gauge"] = volume(tray, core)
    checks[tag + " to fork"] = volume(tray, clip)
checks["locked gauge to fork"] = volume(core, clip)
checks["reverse interference"] = volume(robot, core.rotate((0, 0, 0), (0, 0, 1), 180))
for label, value in checks.items():
    if label == "reverse interference":
        assert value > 0.1
    else:
        assert value < 1e-5, (label, value)


def check_stack():
    # Scan the interior by bounding boxes before expensive BRep intersections.
    overlap = {}
    bounds = {a: A.BoundingBox() for g, a, m, A in parts}
    for i, (g, a, mat, A) in enumerate(parts):
        if g in ("wrist", "fork"):
            continue
        u = bounds[a]
        for h, b, col, B in parts[:i]:
            if h in ("wrist", "fork"):
                continue
            v = bounds[b]
            if any(
                min(getattr(u, k + "max"), getattr(v, k + "max"))
                - max(getattr(u, k + "min"), getattr(v, k + "min"))
                < 0.0001
                for k in "xyz"
            ):
                continue

            q = volume(A, B)
            if q > 0.0001:
                overlap[a + " / " + b] = round(q, 5)
    return overlap


checks["solid intersections"] = check_stack()
assert not checks["solid intersections"], checks
print("Intersections mm3", checks, flush=True)
(CAD / "fit-check.json").write_text(json.dumps(checks, indent=2))
for slug, solid in [
    ("core-gauge", core),
    ("wrist", wrist),
    ("robot", robot),
    ("fork", clip),
    ("midcase", frame),
    ("back", rear),
]:
    solid.exportStep(str(CAD / (slug + ".step")))
    # Put each part at bed height for slicing.
    solid.translate((0, 0, -solid.BoundingBox().zmin)).exportStl(
        str(CAD / (slug + ".stl")), tolerance=0.015, angularTolerance=0.09
    )
for slug, obj, z in [
    ("mainboard", pcb, 7.4),
    ("contact", land, 0.5),
    ("spring", spring, -3.1),
    ("shell", frame, 5),
    ("wrist", wrist, 1),
    ("robot", robot, 1),
]:
    cq.exporters.export(
        cq.Workplane("XY").add(obj).section(z), str(CAD / (slug + ".dxf"))
    )
assembly = cq.Assembly(name="Orbit_C1")
meshes = []
for i, (layer, label, material, solid) in enumerate(parts):
    if layer not in ("wrist", "fork"):
        assembly.add(solid, name=f"{i:03d}_{label}")
    vertices, triangles = solid.copy().tessellate(0.1, 0.31)
    meshes.append(
        dict(
            layer=layer,
            label=label,
            mat=material,
            xyz=[round(k, 4) for p in vertices for k in p.toTuple()],
            tri=[v for t in triangles for v in t],
        )
    )
assembly.export(str(CAD / "Orbit-C1-on-robot.step"))
(PUBLIC / "orbit-c1.json").write_text(json.dumps(meshes, separators=(",", ":")))
print(
    "Exported",
    len(meshes),
    "meshes,",
    sum(len(m["tri"]) // 3 for m in meshes),
    "triangles",
)
