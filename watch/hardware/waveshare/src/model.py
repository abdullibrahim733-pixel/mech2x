"""W1 exact fit solids in millimetres. +Y at 12. Glass up. z0 is the sled stop."""

from layout import *
import cadquery as cq, json
from math import sqrt


def slab(w, h, t, z, r=0, x=0, y=0, e=0):
    p = cq.Workplane("XY", origin=(x, y, z)).box(w, h, t, centered=(True, True, False))
    if r:
        p = p.edges("|Z").fillet(r)
    if e:
        p = p.edges("not |Z").fillet(e)
    return p.val()


def cyl(x, y, z, r, h):
    return cq.Solid.makeCylinder(r, h, cq.Vector(x, y, z))


def group(v):
    return cq.Compound.makeCompound(v)


def key():
    return slab(2.45, 5, 5, -0.2, 0.45, -18.65, 8)


def channels():
    return group([slab(60, 2.55, 1.55, 1, 0, 0, i * 21.86) for i in [-1, 1]])


def slide():
    s = slab(2.8, 45.8, 1.2, 1.175, 1.25, 23.2, 0, 0.18)
    for a in [-1, 1]:
        s = s.fuse(slab(40, 2.05, 1.2, 1.175, 0.55, 2.65, 21.86 * a, 0.14))
    return s.clean()


# 0.2 mm board edge clearance. Wire channel is open on the left.
sled = (
    slab(38, 44, 3.5, 0, 9, e=0.3)
    .cut(key())
    .cut(channels())
    .cut(slab(24.4, 24.4, 4, 0.85, 2.2))
    .cut(slab(14, 17, 6, -1, 2))
    .cut(slab(11, 14, 3, 1.9, 1, -15.6, 0))
)
for x, y in MOUNTS:
    sled = sled.cut(cyl(x, y, -1, 1.15, 4))
fork = slide()


def carrier(robot):
    z = -4.3 if robot else -1.7
    s = slab(43.2, 52, 3.35 - z, z, 11.5, e=0.5)
    if robot:
        # PCB loads from below, top surface contacts ledge at -2.15
        s = s.cut(slab(24.4, 24.4, 2.85, -5, 2.2)).cut(slab(16, 19, 5, -3, 2))
        s = s.cut(slab(12, 15, 4, -4, 1, -13, 0))
        for x, y in MOUNTS:
            s = s.cut(cyl(x, y, -4, 1.15, 5))
        for x in (-16, 16):
            for y in (-19, 19):
                s = s.cut(cyl(x, y, -5, 1.7, 11)).cut(cyl(x, y, -1.8, 3.05, 7))
    else:
        for a in (-1, 1):
            for j in (-1, 1):
                lug = slab(3.4, 8, 5.05, z, 1.5, j * 13.05, a * 26.6, 0.4)
                bore = cq.Solid.makeCylinder(
                    0.95, 6, cq.Vector(j * 13.05 - 3, a * 28, 1), cq.Vector(1, 0, 0)
                )
                s = s.fuse(lug.cut(bore))
    return (
        s.cut(slab(38.56, 44.56, 6, 0, 9.28))
        .cut(channels())
        .fuse(slab(1.45, 4.3, 3.35, 0, 0.27, -18.52, 8))
        .clean()
    )


wrist = carrier(False)
robot = carrier(True)
# Soft replaceable cowl. Side ports are estimates, confirm both sides before use.
skin = (
    slab(45.8, 54.6, 13.4, 4.1, 14.15, e=0.72)
    .cut(slab(42.4, 51.2, 15, 1.7, 12.45))
    .cut(slab(40, 48.8, 5, 15, 11.25))
    .cut(slab(7, 28, 7.5, 6.5, 2, 21, 0))
    .cut(slab(7, 19, 10, 5, 2, -21, 0))
)
for a in [-1, 1]:
    skin = skin.cut(
        cq.Solid.makeCylinder(1.65, 8, cq.Vector(17, 16.5 * a, 9.5), cq.Vector(1, 0, 0))
    )
# Chamfered side ribs are reliefs, retained in the mechanical file.
for a in [-1, 1]:
    for j in range(-4, 5):
        skin = skin.cut(slab(0.78, 2, 6.5, 7.4, 0.34, j * 1.85, a * 27.78, 0.27))


def board():
    s = slab(24, 24, 1.6, 0, 2)
    for x, y in MOUNTS:
        s = s.cut(cyl(x, y, -1, 1.15, 3))
    for x, y in [(a, b) for a in [-4, 4] for b in [-3.25, 3.25]] + [(-8.2, 0)]:
        s = s.cut(cyl(x, y, -1, 0.2, 3))
    return s


blank = board()
parts = []


def add(zone, name, mat, p, printable=False):
    if isinstance(p, list):
        p = group(p)
    assert p.isValid() and p.Volume() > 0, name
    if printable:
        assert len(p.Solids()) == 1, name
        item = p.translate((0, 0, -p.BoundingBox().zmin))
        item.exportStl(
            str(CAD / (name + ".stl")),
            tolerance=0.025,
            angularTolerance=0.16,
            relative=False,
        )
        cq.exporters.export(item, str(CAD / (name + ".step")))
    parts.append((zone, name, mat, p))


add("skin", "01-Pearl-cowl", "pearl", skin, True)
add("sled", "02-Keyed-sled", "alloy", sled, True)
add("fork", "03-Pull-fork", "flame", fork, True)
add("wrist", "04-Wrist-receiver", "pearl", wrist, True)
add("dock", "05-Robot-receiver", "alloy", robot, True)
add(
    "donor",
    "Waveshare-case-reference",
    "titanium",
    slab(42, 50.8, 12.9, 3.8, 12.5, e=1.7),
)
add("donor", "Lens", "glass", slab(39.4, 48.2, 0.7, 16.7, 11.3, e=0.33))
add(
    "donor",
    "Keys",
    "dark",
    [slab(1.47, 4, 3.4, 8.7, 0.68, 21, a * 10.5, 0.33) for a in [-1, 1]],
)
add("donor", "USB-surround", "dark", slab(0.38, 10.3, 4.21, 8.1, 0.14, 21.16))
add("donor", "USB-C", "black", slab(0.08, 8.8, 3.12, 8.65, 0.03, 21.38))
add("donor", "USB-tongue", "titanium", slab(0.1, 6.3, 0.56, 9.89, 0.03, 21.45))
add(
    "donor",
    "Speaker",
    "dark",
    [slab(0.18, 7.5, 1.72, 12.8, 0.05, -21, a * 4.6) for a in [-1, 1]],
)
add(
    "donor",
    "Mic-ports",
    "black",
    [
        cq.Solid.makeCylinder(
            0.58, 1.6, cq.Vector(19.3, 16.5 * a, 9.5), cq.Vector(1, 0, 0)
        )
        for a in (-1, 1)
    ],
)
add(
    "tape",
    "Bond-template",
    "dark",
    slab(35, 40, 0.30, 3.5, 8)
    .cut(slab(26, 26, 2, 3, 3))
    .cut(slab(10, 15, 2, 3, 1, -16)),
)
for zone, z in [("watchpcb", 0.85), ("bodypcb", -3.75)]:

    def put(n, m, v):
        add(zone, zone + "-" + n, m, v)

    put("FR4", "pcb", blank.translate((0, 0, z)))
    put("lands", "gold", [cyl(x, y, z - 0.015, 1.5, 0.015) for x, y in PINS])
    put("bases", "gold", [cyl(x, y, z + 1.6, 1.25, 0.02) for x, y in PINS])
    put(
        "leads",
        "gold",
        [slab(2.1, 2.5, 0.02, z + 1.6, 0, -10.3, y) for y in [-5.5, 0, 5.5]],
    )
    put("R", "dark", [slab(2, 1.25, 0.54, z + 1.6, 0.08, -7, y) for y in [-5.5, 5.5]])
    put("D", "black", [slab(1.7, 1.25, 0.95, z + 1.6, 0.09, 0, y) for y in [-5.5, 5.5]])
    put(
        "mark",
        "pearl",
        [slab(0.18, 1.22, 0.02, z + 2.55, 0, -0.54, y) for y in [-5.5, 5.5]],
    )
    put(
        "ends",
        "alloy",
        [
            slab(0.44, 0.85, 0.25, z + 1.6, 0.04, q, y)
            for q in [-8.1, -5.9, -1.08, 1.08]
            for y in [-5.5, 5.5]
        ],
    )
add("bodypcb", "P1-P4-feet", "gold", [cyl(x, y, -2.13, 0.914, 0.38) for x, y in PINS])
add("bodypcb", "Barrels", "gold", [cyl(x, y, -1.75, 0.76, 2.09) for x, y in PINS])
add("tips", "Contact-travel", "gold", [cyl(x, y, -0.23, 0.532, 1.065) for x, y in PINS])
for mode, hide in [("Wrist", "dock bodypcb tips"), ("Robot", "wrist")]:
    ass = cq.Assembly(name="Orbit-W1-" + mode)
    for g, n, m, p in parts:
        if g not in hide.split():
            ass.add(p, name=n)
    ass.export(str(CAD / ("W1-" + mode + ".step")))
# Actual solid sections for inspection.
cq.exporters.export(cq.Workplane(obj=blank).section(0.5), str(CAD / "W1-board.dxf"))
# Verify full travel, insertion, stops, collision-free mating with pins compressed.
checks = []


def check(a, b, n):
    v = a.intersect(b).Volume()
    checks.append(f"{n}    overlap {v:.6f} mm3")
    assert v < 1e-5, n


for lab, s in [("wrist", wrist), ("robot", robot)]:
    check(s, sled, lab + " sled")
    check(s, fork, lab + " fork")
    check(s, fork.translate((17, 0, 0)), lab + " half-removed fork")
    assert s.intersect(sled.rotate((0, 0, 0), (0, 0, 1), 180)).Volume() > 1
    check(s, sled.translate((0, 0, 1)), lab + " approach")
check(sled, fork, "core fork")
check(sled, blank.translate((0, 0, 0.85)), "core PCB")
check(robot, blank.translate((0, 0, -3.75)), "dock PCB")
check(skin, next(p for g, n, m, p in parts if n == "Lens"), "glass")
assert fork.intersect(sled.translate((0, 0, 1))).Volume() > 2
for g, n, m, p in parts:
    if g in ("bodypcb", "tips"):
        check(robot, p, "receiver " + n)
    if g == "watchpcb":
        check(sled, p, "sled " + n)
    if g == "donor":
        check(skin, p, "cowl " + n)
(ROOT / "checks" / "fit.txt").write_text(
    "\n".join(checks)
    + "\nReverse insertion blocked in both receivers. Locked lift of 1 mm blocked. CAD nominal only.\n"
)
data = []
for g, n, m, p in parts:
    v, t = p.copy().tessellate(0.035, 0.2)
    data.append([g, n, m, [[round(c, 5) for c in pt.toTuple()] for pt in v], t])
(CAD / "mesh.json").write_text(json.dumps(data, separators=(",", ":")))
print(len(parts), "parts,", len(checks), "clearance checks")
