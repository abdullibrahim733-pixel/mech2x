"""Generate a logical KiCad sheet with named buses. Ordinal pins are abstract."""

from design import PCB
from uuid import uuid5, NAMESPACE_URL
from itertools import count
import csv

ids = count()


def uid():
    return str(uuid5(NAMESPACE_URL, "MECH2X/C1/sheet/" + str(next(ids))))


root = uid()
units = []
page = []
connections = []


def text(s, x, y, h=1.65):
    page.append(
        f'(text "{s}" (exclude_from_sim no)(at {x} {y} 0)(effects(font(size {h} {h}))(justify left bottom))(uuid "{uid()}"))'
    )


def block(ref, label, x, y, pins):
    w = 39.37
    height = (len(pins) + 1) * 3.81
    lib = ref + "_" + label.split()[0].replace("-", "_").replace("/", "_")
    name = "C1:" + lib

    def prop(field, value, xx, yy, size):
        return f'(property "{field}" "{value}" (at {xx} {yy} 0)(effects(font(size {size} {size}))(justify left)))'

    units.append(f'''(symbol "{name}" (pin_names(offset 1.27)) (pin_numbers hide)
        (in_bom no)(on_board yes)
        {prop("Reference", ref, 0, 5.08, 1.5)}
        {prop("Value", label, 0, 2.54, 1.27)}
        (symbol "{lib}_0_1" (rectangle(start 0 0)(end {w} {-height})(stroke(width 0.3)(type default))(fill(type background))))
        (symbol "{lib}_1_1"''')
    props = prop("Reference", ref, x, y - 5.08, 1.5) + prop(
        "Value", label, x, y - 2.54, 1.27
    )
    page.append(
        f'(symbol(lib_id "{name}")(at {x} {y} 0)(unit 1)(in_bom no)(on_board yes)(dnp no)(uuid "{uid()}"){props}'
    )
    for num, (pin, net) in enumerate(pins, 1):
        d = num * 3.81
        units.append(f'''(pin passive line(at -3.81 {-d} 0)(length 3.81)
        (name "{pin}" (effects(font(size 1.27 1.27))))
        (number "{num}" (effects(font(size 1.27 1.27)))))''')
        page.append(f'(pin "{num}" (uuid "{uid()}"))')
        connections.append((ref, pin, net))
    units.append("))")
    page.append(
        f'(instances(project "Orbit-C1" (path "/{root}" (reference "{ref}")(unit 1)))))'
    )
    for num, (pin, net) in enumerate(pins, 1):
        py = round(y + num * 3.81, 4)
        px = round(x - 7.62, 4)
        page.append(
            f'(wire(pts(xy {px} {py})(xy {round(x - 3.81, 4)} {py}))(stroke(width 0)(type default))(uuid "{uid()}"))'
        )
        page.append(
            f'(label "{net}" (at {px} {py} 180)(effects(font(size 1.27 1.27))(justify right bottom))(uuid "{uid()}"))'
        )


text("MECH2X   /   ORBIT ONE     C1       ELECTRICAL ARCHITECTURE", 19, 20, 3)
text(
    "Logical interfaces only. Match net labels across blocks. Verify physical pin numbers, footprints, rails, protection and passives before capture.",
    19,
    28,
)
text("01    COMPUTE", 19, 41, 2.1)
text("02    INPUT AND POWER", 118, 41, 2.1)
text("03    DISPLAY AND AUDIO", 217, 41, 2.1)
text("04    DOCK AND SERVICE", 315, 41, 2.1)
v = ("VDD", "V3V3")
g = ("Ground", "GND")
i2c = [("SDA", "I2C_SDA"), ("SCL", "I2C_SCL")]
qs = [
    "DISP_D0",
    "DISP_D1",
    "DISP_D2",
    "DISP_D3",
    "DISP_SCK",
    "DISP_CS",
    "DISP_RST",
    "DISP_TE",
    "TOUCH_INT",
    "TOUCH_RST",
]
pins = dict(zip([4, 5, 6, 7, 11, 12, 8, 13, 38, 9], qs))
pins.update(
    {
        15: "I2C_SDA",
        14: "I2C_SCL",
        19: "USB_DM",
        20: "USB_DP",
        41: "BCLK",
        18: "WS",
        40: "SPK_DATA",
        42: "MIC_DATA",
        16: "AMP_EN",
        43: "CORE_TX",
        44: "CORE_RX",
        21: "SEAT_N",
        2: "USER_N",
        0: "BOOT_N",
    }
)
block(
    "U1",
    "ESP32-S3-WROOM-1U",
    52.07,
    55.88,
    [v, g, ("Enable", "EN")] + [("GPIO" + str(p), n) for p, n in pins.items()],
)
block(
    "SW1",
    "Key and boot test points",
    52.07,
    177.8,
    [("User key", "USER_N"), ("Download strap", "BOOT_N"), ("Reset RC", "EN"), g],
)
block("ANT1", "External flex antenna", 52.07, 218.44, [("U1 coax port", "ANT_FEED"), g])
# The factory connector is on U1. This sheet treats its coax as a separate link.
block("RF1", "U1 RF port", 52.07, 245.11, [("Feed", "ANT_FEED"), g])
block(
    "J1",
    "USB-C sink and D1 ESD",
    152.4,
    55.88,
    [
        ("VBUS", "VBUS5"),
        ("D- protected", "USB_DM"),
        ("D+ protected", "USB_DP"),
        ("CC1", "CC1_RD"),
        ("CC2", "CC2_RD"),
        g,
    ],
)
block(
    "R1",
    "Two discrete Rd resistors",
    152.4,
    96.52,
    [("Rd1  5.1k", "CC1_RD"), ("Rd2  5.1k", "CC2_RD"), g],
)
block(
    "U2",
    "BQ24074 power path",
    152.4,
    127,
    [("IN", "VBUS5"), ("BAT", "VBAT"), ("TS", "PACK_NTC"), ("OUT", "SYS"), g],
)
block(
    "J3",
    "Protected 1S pack",
    152.4,
    165.1,
    [("Positive", "VBAT"), ("Thermistor", "PACK_NTC"), g],
)
block("U3", "TPS63021 and L1", 152.4, 195.58, [("VIN", "SYS"), ("Output", "V3V3"), g])
block(
    "U6",
    "Panel supply TBD",
    152.4,
    226.06,
    [("VIN", "SYS"), ("Bias group", "BIAS_TBD"), g],
)
block(
    "J2",
    "Panel and touch interface",
    250.19,
    55.88,
    [("Panel rails", "BIAS_TBD"), g] + [(p, p) for p in qs] + i2c,
)
block(
    "MIC1",
    "I2S microphone",
    250.19,
    128.27,
    [v, g, ("Clock", "BCLK"), ("Word select", "WS"), ("Out", "MIC_DATA")],
)
block(
    "U4",
    "MAX98357A",
    250.19,
    167.64,
    [
        ("VDD", "SYS"),
        g,
        ("Serial data", "SPK_DATA"),
        ("Clock", "BCLK"),
        ("Word select", "WS"),
        ("Shutdown", "AMP_EN"),
        ("OUT+", "SPK_P"),
        ("OUT-", "SPK_N"),
    ],
)
block(
    "SP1",
    "8 ohm speaker",
    250.19,
    219.71,
    [("Positive", "SPK_P"), ("Negative", "SPK_N")],
)
block("U5", "PCF85063A and Y1", 250.19, 246.38, [v, g] + i2c)
block(
    "J4",
    "Rear flex and D2 ESD",
    349.25,
    55.88,
    [
        ("1    Return A", "GND"),
        ("2    Data out", "CORE_TX"),
        ("3    Data in", "CORE_RX"),
        ("4    Return B", "GND"),
        ("5    Detect", "SEAT_N"),
    ],
)
block(
    "J5",
    "Robot socket header",
    349.25,
    99.06,
    [
        ("1    Return A", "GND"),
        ("2    Robot RX", "CORE_TX"),
        ("3    Robot TX", "CORE_RX"),
        ("4    Return B", "GND"),
        ("5    Strap to GND", "SEAT_N"),
    ],
)
for i, line in enumerate(
    [
        "MX1     /     115200 8N1",
        "Use 3.3 V logic. Body power is separate.",
        "Pull SEAT_N up on the core.",
        "Keep lines high impedance until seated.",
        "Reserve locations 6-8. No dock charging.",
        "",
        "Before releasing copper",
        "Select ESD and power-off isolation.",
        "Confirm panel rails and logic levels.",
        "Verify RF keep-out and flex drawing.",
        "Set charge current from the actual pack.",
        "Add all bypass, bias and timing networks.",
        "Review strap pins, boot and brownout.",
        "Run ERC, DRC and hardware bring-up.",
    ]
):
    text(line, 314, 149 + i * 6.3, 1.65 if i not in (0, 6) else 2)
sheet = f'''(kicad_sch (version 20250114) (generator "orbit")(uuid "{root}") (paper "A3")
(title_block(title "Orbit One   /   Logical interfaces only")(rev "C1")(company "MECH2X"))
(lib_symbols {" ".join(units)})
{" ".join(page)}
(sheet_instances(path "/" (page "1"))))'''
(PCB / "Orbit-C1.kicad_sch").write_text(sheet)
with open(PCB / "signals.csv", "w") as f:
    w = csv.writer(f)
    w.writerow(["Block", "Logical pin", "Net"])
    w.writerows(connections)
(PCB / "C1.kicad_sym").write_text(
    '(kicad_symbol_lib (version 20241209) (generator "orbit")\n'
    + "\n".join(units).replace('(symbol "C1:', '(symbol "')
    + "\n)"
)
(PCB / "sym-lib-table").write_text(
    '(sym_lib_table (version 7) (lib (name "C1")(type "KiCad")(uri "${KIPRJMOD}/C1.kicad_sym")(options "")(descr "C1 abstract interfaces")))'
)
