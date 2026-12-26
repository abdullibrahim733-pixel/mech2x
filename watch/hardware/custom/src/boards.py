"""KiCad 10 PCB studies. Run with the system Python that ships pcbnew."""

from design import *
import pcbnew as K
import csv

mm = K.FromMM


def pos(x, y):
    return K.VECTOR2I(mm(125 + x), mm(95 - y))


def vector(x, y):
    return K.VECTOR2I(mm(x), mm(y))


def draw(board, layer, a, b, mid=None):
    item = K.PCB_SHAPE(board)
    item.SetLayer(layer)
    item.SetWidth(mm(0.08))
    if mid:
        item.SetShape(K.SHAPE_T_ARC)
        item.SetArcGeometry(pos(*a), pos(*mid), pos(*b))
    else:
        item.SetShape(K.SHAPE_T_SEGMENT)
        item.SetStart(pos(*a))
        item.SetEnd(pos(*b))
    board.Add(item)


def outline(board, w, h, r):
    x = w / 2
    y = h / 2
    for i in [-1, 1]:
        draw(board, K.Edge_Cuts, (-x + r, i * y), (x - r, i * y))
        draw(board, K.Edge_Cuts, (i * x, -y + r), (i * x, y - r))
        for j in [-1, 1]:
            draw(
                board,
                K.Edge_Cuts,
                (i * x, j * (y - r)),
                (i * (x - r), j * y),
                (i * (x - r + r / 2**0.5), j * (y - r + r / 2**0.5)),
            )


def note(board, text, x, y, size=0.65):
    t = K.PCB_TEXT(board)
    t.SetLayer(K.Dwgs_User)
    t.SetText(text)
    t.SetTextSize(vector(size, size))
    t.SetTextThickness(mm(0.095))
    t.SetPosition(pos(x, y))
    board.Add(t)


def base(w, h, r, t, lyr=2):
    b = K.BOARD()
    b.SetCopperLayerCount(lyr)
    b.GetDesignSettings().SetBoardThickness(mm(t))
    outline(b, w, h, r)
    return b


def save(b, name):
    K.SaveBoard(str(PCB / (name + ".kicad_pcb")), b)


def board_study():
    b = base(35, 41, 7.5, 1, 4)
    for ref, name, x, y, w, h, t in PARTS:
        for i in [-1, 1]:
            draw(b, K.Dwgs_User, (x - w / 2, y + i * h / 2), (x + w / 2, y + i * h / 2))
            draw(b, K.Dwgs_User, (x + i * w / 2, y - h / 2), (x + i * w / 2, y + h / 2))
        note(b, ref, x, y, min(0.88, w / len(ref) * 0.67, h * 0.52))
    note(b, "ORBIT ONE    /    C1     •     PCB ENVELOPES", 0, 24.7, 1.1)
    note(b, "35 x 41 mm     /     R7.5     /     1.0 mm    /    4L", 0, 22.6, 0.75)
    note(b, "Placement only   •   no component lands or traces", 0, -23, 0.8)
    save(b, "C1-main-placement")


def pad(board, ref, n, net, x, y, w, h, layer=K.F_Cu, drill=0):
    fp = K.FOOTPRINT(board)
    fp.SetReference(ref)
    fp.SetValue(net.GetNetname() if net else "NC")
    fp.SetPosition(pos(x, y))
    fp.Reference().SetVisible(False)
    fp.Value().SetVisible(False)
    board.Add(fp)
    p = K.PAD(fp)
    p.SetNumber(str(n))
    p.SetPosition(pos(x, y))
    p.SetSize(vector(w, h))
    p.SetShape(K.PAD_SHAPE_CIRCLE if w == h else K.PAD_SHAPE_RECT)
    if drill:
        p.SetAttribute(K.PAD_ATTRIB_PTH)
        p.SetDrillSize(vector(drill, drill))
        p.SetLayerSet(K.PAD.PTHMask())
    else:
        p.SetAttribute(K.PAD_ATTRIB_SMD)
        s = K.LSET()
        s.AddLayer(layer)
        s.AddLayer(K.F_Mask if layer == K.F_Cu else K.B_Mask)
        p.SetLayerSet(s)
    if net:
        p.SetNet(net)
    fp.Add(p)


def track(board, net, layer, pts):
    for a, b in zip(pts, pts[1:]):
        t = K.PCB_TRACK(board)
        t.SetWidth(mm(0.22))
        t.SetLayer(layer)
        t.SetStart(pos(*a))
        t.SetEnd(pos(*b))
        t.SetNet(net)
        board.Add(t)


def via(board, net, x, y):
    v = K.PCB_VIA(board)
    v.SetPosition(pos(x, y))
    v.SetWidth(mm(0.58))
    v.SetDrill(mm(0.3))
    v.SetNet(net)
    board.Add(v)


def breakout(watch):
    b = base(19, 19, 2, 0.8) if watch else base(22, 22, 2, 1)
    for n, signal, x, y in CONTACTS:
        if n > 5 and not watch:
            continue
        net = None
        if n <= 5:
            name = signal if signal != "GND" else ("GND_A" if n == 1 else "GND_B")
            net = K.NETINFO_ITEM(b, name)
            b.Add(net)
        if watch:
            pad(b, "TP" + str(n), 1, net, x, y, 2.5, 2.5, K.B_Cu)
            if net:
                # B-side lands, tented fan-out vias, hand-bonded flex on F.Cu.
                y2 = (3 - n) * 1.0
                vy = (3 - n) * 2.82
                via(b, net, 8.69, vy)
                track(
                    b,
                    net,
                    K.B_Cu,
                    [(x, y)] + ([(6.9, y)] if n in [1, 5] else []) + [(8.69, vy)],
                )
                track(
                    b,
                    net,
                    K.F_Cu,
                    [(8.69, vy)] + ([(8.69, y2)] if n in [2, 4] else []) + [(7.42, y2)],
                )
                pad(b, "J" + str(n), 1, net, 7.42, y2, 1.13, 0.6)
        else:
            pad(b, "P" + str(n), 1, net, x, y, 1.68, 1.68, K.F_Cu)
            y2 = (3 - n) * 2.54
            pad(b, "J" + str(n), 1, net, 9.35, y2, 1.65, 1.65, K.F_Cu, 0.85)
            track(
                b,
                net,
                K.F_Cu,
                [(x, y)] + ([(7, y)] if n in [1, 5] else []) + [(9.35, y2)],
            )
    note(
        b,
        ("CORE    /    B.Cu lands" if watch else "SOCKET    /    F.Cu springs"),
        0,
        14,
        0.94,
    )
    note(b, "C1   •   hand assembly trial   •   verify pad stack", 0, -14, 0.68)
    save(b, "C1-lands" if watch else "C1-springs")


board_study()
breakout(True)
breakout(False)
with open(PCB / "placement.csv", "w") as f:
    c = csv.writer(f)
    c.writerow(["Ref", "Function", "X_mm", "Y_mm", "W_mm", "L_mm", "Z_height_mm"])
    c.writerows(PARTS)
with open(PCB / "contacts.csv", "w") as f:
    c = csv.writer(f)
    c.writerow(["Pad", "Core signal", "Front X_mm", "Front Y_mm", "Robot side"])
    for n, s, x, y in CONTACTS:
        c.writerow(
            [
                n,
                s,
                x,
                y,
                ["GND", "RX", "TX", "GND", "GND", "no pin", "no pin", "no pin"][n - 1],
            ]
        )
