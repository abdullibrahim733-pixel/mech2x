"""KiCad native sheet with embedded and project-local symbols."""

from layout import *
from uuid import uuid5, NAMESPACE_URL


def guid(v):
    return str(uuid5(NAMESPACE_URL, "mech2x/W1/" + v))


root = guid("sheet")


def attrs(n, v, x, y, hide=False):
    return f'(property "{n}" "{v}" (at {x} {y} 0)(effects(font(size 1.27 1.27)){"(hide yes)" if hide else ""}))'


def line(points):
    return (
        "(polyline(pts"
        + "".join(f"(xy {x} {y})" for x, y in points)
        + ")(stroke(width 0.32)(type default))(fill(type none)))"
    )


def symbol(kind):
    if kind == "Wire":
        shape = line(
            [
                (-10.16, 20.32),
                (5.08, 20.32),
                (5.08, -20.32),
                (-10.16, -20.32),
                (-10.16, 20.32),
            ]
        )
        pins = [
            (10.16, 15.24, 180, "A"),
            (10.16, 0, 180, "GND"),
            (10.16, -15.24, 180, "B"),
        ]
    elif kind == "Mate":
        shape = "(circle(center 1.27 0)(radius 1.27)(stroke(width 0.35)(type default))(fill(type none)))"
        pins = [(-5.08, 0, 0, "~")]
    elif kind == "R0805":
        shape = line(
            [(-2.54, 1.27), (2.54, 1.27), (2.54, -1.27), (-2.54, -1.27), (-2.54, 1.27)]
        )
        pins = [(-7.62, 0, 0, "~"), (7.62, 0, 180, "~")]
    else:
        shape = (
            line([(-2.54, -2.54), (0, 2.54), (2.54, -2.54), (-2.54, -2.54)])
            + line([(-2.54, 1.27), (-2.54, 2.54), (2.54, 2.54), (2.54, 3.81)])
            + line([(0, -2.54), (0, 2.54)])
        )
        pins = [(0, 7.62, 270, "~"), (0, -7.62, 90, "~")]
    ref = {"Mate": "P", "R0805": "R", "SOD323": "D", "Wire": "J"}[kind]
    data = (
        f'(symbol "W1:{kind}" (pin_names(offset 1.27))(in_bom yes)(on_board yes)'
        + attrs("Reference", ref, 0, 6)
        + attrs("Value", kind, 0, 4)
        + attrs("Footprint", "W1:" + kind, 0, 0, True)
        + f'(symbol "{kind}_0_1" {shape})(symbol "{kind}_1_1" '
    )
    for i, (x, y, a, n) in enumerate(pins, 1):
        data += f'(pin passive line(at {x} {y} {a})(length 5.08)(name "{n}" (effects(font(size 1.27 1.27))))(number "{i}" (effects(font(size 1.1 1.1)))))'
    return data + "))"


def schematic():
    elements = []

    def add(s):
        elements.append("(" + s + f'(uuid "{guid(str(len(elements)))}"))')

    def xy(p):
        return " ".join(str(round(i * 2.54, 4)) for i in p)

    def wire(a, b):
        add(f"wire(pts(xy {xy(a)})(xy {xy(b)}))(stroke(width 0)(type default))")

    def name(p, n):
        add(
            f'label "{n}" (at {xy(p)} 0)(effects(font(size 1.27 1.27))(justify left bottom))'
        )

    def txt(x, y, s, h=1.7):
        add(
            f'text "{s}" (exclude_from_sim no)(at {x} {y} 0)(effects(font(size {h} {h}))(justify left bottom))'
        )

    def part(ref, x, y, dx=0, dy=-5):
        kind, val, _, _, nets = ITEMS[ref]
        props = (
            attrs("Reference", ref, x * 2.54 + dx, y * 2.54 + dy - 2.54)
            + attrs("Value", val, x * 2.54 + dx, y * 2.54 + dy)
            + attrs("Footprint", "W1:" + kind, 0, 0, True)
        )
        p = "".join(
            f'(pin "{n + 1}" (uuid "{guid(ref + str(n))}"))' for n in range(len(nets))
        )
        elements.append(
            f'(symbol(lib_id "W1:{kind}")(at {xy((x, y))} 0)(unit 1)(in_bom yes)(on_board yes)(dnp no)(uuid "{guid(ref)}"){props}{p}(instances(project "{NAME}" (path "/{root}" (reference "{ref}")(unit 1)))))'
        )

    txt(23, 23, "MECH2X     /     ORBIT ONE      +      WAVESHARE     2.06", 3.1)
    txt(
        23,
        32,
        "W1      •      One passive board per side. Fit the four spring pins only on the robot. Both boards face up.",
        1.9,
    )
    part("J1", 16, 34, -2, -23)
    for i, y in enumerate([28, 40], 1):
        part("R" + str(i), 34, y)
        part("D" + str(i), 51, y + 6, 15, 1)
        part("P" + str(i), 72, y, 2, -4)
        wire((20, y), (31, y))
        name((24, y), "AB"[i - 1])
        wire((37, y), (51, y))
        name((40, y), "LINK_" + "AB"[i - 1])
        wire((51, y), (70, y))
        wire((51, y), (51, y + 3))
        add(f"junction(at {xy((51, y))})(diameter 0)(color 0 0 0 0)")
        wire((51, y + 9), (51, y + 10))
        wire((51, y + 10), (53, y + 10))
        name((53, y + 10), "GND")
        for a in (0, 1):
            yy = y + 6 * a
            if a:
                part("P" + str(i + 2), 72, yy, 2, -4)
                wire((62, yy), (70, yy))
                name((62, yy), "GND")
    wire((20, 34), (22, 34))
    name((22, 34), "GND")
    txt(205, 50, "J1   /   solder leads", 2.2)
    for a, s in enumerate(
        [
            "Pin        Watch                   Body",
            "1    A     TP13  TX               MCU  RX",
            "2    G     TP4   GND             Ground",
            "3    B     TP6   RX                MCU  TX",
            "",
            "P1 / P2     A / B signal pair",
            "P3 / P4     Common return",
            "D1 / D2     Pin 1 is cathode (bar)",
        ]
    ):
        txt(205, 59 + a * 7, s, 1.58)
    txt(
        23,
        142,
        "Fit R1, R2, D1 and D2 on the front of both boards. On the watch leave P1–P4 bare. Keep the rear gold lands clean.",
        1.75,
    )
    txt(
        23,
        150,
        "Robot front springs touch watch rear lands. Match the +Y index. Two 470 ohm resistors per end-to-end path. No power pin.",
        1.75,
    )
    txt(
        23,
        158,
        "TP13 = GPIO43, TP6 = GPIO44   /   3.3 V only   /   115200 8N1    /    Mate unpowered    /    Bench verification pending    /    USB-C stays on the donor.",
        1.75,
    )
    lib = "\n".join(symbol(k) for k in ["Wire", "R0805", "SOD323", "Mate"])
    (PCB / "W1.kicad_sym").write_text(
        '(kicad_symbol_lib (version 20241209) (generator "orbit")\n'
        + lib.replace('(symbol "W1:', '(symbol "')
        + ")"
    )
    (PCB / "sym-lib-table").write_text(
        '(sym_lib_table (version 7) (lib (name "W1")(type "KiCad")(uri "${KIPRJMOD}/W1.kicad_sym")(options "")(descr "Orbit W1")))'
    )
    (PCB / "fp-lib-table").write_text(
        '(fp_lib_table (version 7) (lib (name "W1")(type "KiCad")(uri "${KIPRJMOD}/W1.pretty")(options "")(descr "Orbit W1")))'
    )
    (PCB / (NAME + ".kicad_pro")).write_text(
        '{"meta":{"filename":"Orbit-W1.kicad_pro","version":1}}'
    )
    (
        PCB / (NAME + ".kicad_sch")
    ).write_text(f'''(kicad_sch (version 20250114) (generator "orbit")(uuid "{root}") (paper "A4")
 (title_block(title "Orbit One   /   Universal UART contact board")(rev "W1")(company "MECH2X"))
 (lib_symbols {lib}){" ".join(elements)}(sheet_instances(path "/" (page "1"))))''')


if __name__ == "__main__":
    schematic()
