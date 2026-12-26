"""Run with the system KiCad Python bindings."""

from netlist import *
import pcbnew as k

mm = k.FromMM


def vec(x, y):
    return k.VECTOR2I(mm(x), mm(y))


def pos(x, y):
    return vec(100 + x, 100 - y)


b = k.BOARD()
b.SetCopperLayerCount(2)
b.GetDesignSettings().SetBoardThickness(mm(1.6))
b.GetDesignSettings().SetAuxOrigin(pos(-12, -12))
nets = {}
for n in ("GND", "A", "B", "LINK_A", "LINK_B"):
    nets[n] = k.NETINFO_ITEM(b, "/" + n)
    b.Add(nets[n])


def graphic(a, c, m=None, layer=k.Edge_Cuts):
    s = k.PCB_SHAPE(b)
    s.SetLayer(layer)
    s.SetWidth(mm(0.08 if layer == k.Edge_Cuts else 0.15))
    if m:
        s.SetShape(k.SHAPE_T_ARC)
        s.SetArcGeometry(pos(*a), pos(*m), pos(*c))
    else:
        s.SetShape(k.SHAPE_T_SEGMENT)
        s.SetStart(pos(*a))
        s.SetEnd(pos(*c))
    b.Add(s)


for i in (-1, 1):
    graphic((-10, 12 * i), (10, 12 * i))
    graphic((12 * i, -10), (12 * i, 10))
    for j in (-1, 1):
        graphic(
            (10 * i, 12 * j), (12 * i, 10 * j), ((10 + 2**0.5) * i, (10 + 2**0.5) * j)
        )


def silk(t, x, y, z=0.83, back=False):
    a = k.PCB_TEXT(b)
    a.SetLayer(k.B_SilkS if back else k.F_SilkS)
    a.SetMirrored(back)
    a.SetText(t)
    a.SetPosition(pos(x, y))
    a.SetTextSize(vec(z, z))
    a.SetTextThickness(mm(0.14))
    b.Add(a)


def track(n, pts, back=False):
    for a, c in zip(pts, pts[1:]):
        s = k.PCB_TRACK(b)
        s.SetNet(nets[n])
        s.SetLayer(k.B_Cu if back else k.F_Cu)
        s.SetWidth(mm(0.48 if n == "GND" else 0.32))
        s.SetStart(pos(*a))
        s.SetEnd(pos(*c))
        b.Add(s)


def via(n, x, y):
    v = k.PCB_VIA(b)
    v.SetNet(nets[n])
    v.SetPosition(pos(x, y))
    v.SetWidth(mm(0.85))
    v.SetDrill(mm(0.4))
    b.Add(v)


def fp(ref, kind, val, x, y):
    f = k.FOOTPRINT(b)
    f.SetFPID(k.LIB_ID("W1", kind))
    f.SetPosition(pos(x, y))
    f.SetReference(ref)
    f.SetValue(val)
    f.Reference().SetVisible(False)
    f.Value().SetVisible(False)
    f.SetAttributes(
        k.FP_SMD
        if kind in ("R0805", "SOD323")
        else k.FP_EXCLUDE_FROM_POS_FILES
        | (k.FP_EXCLUDE_FROM_BOM if kind == "M2" else 0)
    )
    if kind != "M2":
        f.SetPath(k.KIID_PATH("/" + root + "/" + guid(ref)))
    else:
        f.SetBoardOnly(True)
    b.Add(f)
    return f


def pad(f, n, x, y, w, h, net, back=False, paste=False):
    p = k.PAD(f)
    p.SetPosition(pos(x, y))
    p.SetSize(vec(w, h))
    p.SetShape(k.PAD_SHAPE_RECT if w != h else k.PAD_SHAPE_CIRCLE)
    if net:
        p.SetAttribute(k.PAD_ATTRIB_SMD)
        p.SetNumber(str(n))
        p.SetNet(nets[net])
        ls = k.LSET()
        for l in [k.B_Cu, k.B_Mask] if back else [k.F_Cu, k.F_Mask]:
            ls.AddLayer(l)
        if paste:
            ls.AddLayer(k.F_Paste)
        p.SetLayerSet(ls)
    else:
        p.SetAttribute(k.PAD_ATTRIB_NPTH)
        p.SetDrillSize(vec(w, h))
        p.SetLayerSet(k.PAD.UnplatedHoleMask())
    f.Add(p)


def save(f):
    k.PCB_IO_KICAD_SEXPR().FootprintSave(str(PCB / "W1.pretty"), f)


for ref, (kind, val, x, y, ns) in ITEMS.items():
    f = fp(ref, kind, val, x, y)
    if kind == "Wire":
        for i, n in enumerate(ns):
            pad(f, i + 1, x, (1 - i) * 5.5, 2.1, 2.5, n)
    elif kind == "Mate":
        pad(f, 1, x, y, 2.5, 2.5, ns[0])
        pad(f, 1, x, y, 3, 3, ns[0], True)
    else:
        isr = kind == "R0805"
        for i, n in enumerate(ns):
            pad(
                f,
                i + 1,
                x + (2 * i - 1) * (RSEP if isr else DSEP),
                y,
                1.05 if isr else 0.94,
                1.45 if isr else 0.9,
                n,
                paste=True,
            )
    save(f)
for i, (x, y) in enumerate(MOUNTS):
    f = fp("H" + str(i + 1), "M2", "M2 clear", x, y)
    pad(f, 0, x, y, 2.3, 2.3, None)
    save(f)
for j, a in enumerate(["A", "B"]):
    s = 1 - 2 * j
    y = s * 5.5
    track(a, [(-10.3, y), (-7 - RSEP, y)])
    track("LINK_" + a, [(-7 + RSEP, y), (-4, y), (-DSEP, y)])
    track("GND", [(DSEP, y), (4, y)])
    for x, n in [(-4, "LINK_" + a), (4, "GND")]:
        via(n, x, 3.25 * s)
        for back in [True, False]:
            track(n, [(x, y), (x, 3.25 * s)], back)
    track("GND", [(4, s * 3.25), (4, 0)], True)
    silk("R" + str(j + 1), -7, s * 3.9)
    silk("D" + str(j + 1), 0, s * 3.95)
    graphic((-1.95, y - 0.7), (-1.95, y + 0.7), layer=k.F_SilkS)
    silk("P" + str(1 + j), -4, s * 7.65)
    silk("P" + str(3 + j), 4, s * 7.65)
    silk(a, -10.35, s * 3.3)
    silk(a, -4, s * 8, back=True)
    silk("G", 4, s * 8, back=True)
via("GND", -8.2, 0)
track("GND", [(-10.3, 0), (-8.2, 0)])
track("GND", [(-8.2, 0), (4, 0)], True)
silk("G", -10.35, 1.98)
silk("W1", 0, 0, 1.2)
silk("3V3", 8, 0)
silk("MECH2X", 0, -9.8)
silk("ORBIT", 0, 0, 1.15, True)
for back in (False, True):
    silk("+Y", 0, 10.1, 0.95, back)
schematic()
k.SaveBoard(str(PCB / (NAME + ".kicad_pcb")), b)
