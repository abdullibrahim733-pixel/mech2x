"""A4 landscape drawing and assembly review. Origin in the page's top left, mm."""

from design import *
from reportlab.pdfgen.canvas import Canvas
from reportlab.lib.units import mm
from reportlab.lib.colors import HexColor
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.lib.utils import simpleSplit
from pypdf import PdfWriter
import shutil

for name, src in [
    ("body", "LiberationSans-Regular"),
    ("bold", "LiberationSans-Bold"),
    ("mono", "LiberationMono-Regular"),
]:
    pdfmetrics.registerFont(TTFont(name, "/usr/share/fonts/liberation/" + src + ".ttf"))
c = Canvas(str(DOC / "mechanical.pdf"), pagesize=(297 * mm, 210 * mm))
c.setTitle("MECH2X   /   Orbit One C1   /   Mechanical study")
ink = "#1B1E1E"
mute = "#525957"
faint = "#AFB4AE"
accent = "#D74D17"
paper = "#F1F2EF"
deep = "#164940"
snow = "#FFFFFF"


def y(t):
    return (210 - t) * mm


def fill(col):
    c.setFillColor(HexColor(col))


def line(x1, y1, x2, y2, col=faint, d=0.18):
    c.setLineWidth(d * mm)
    c.setStrokeColor(HexColor(col))
    c.line(x1 * mm, y(y1), x2 * mm, y(y2))


def rect(x, t, w, h, r=0, col=None, stroke=None, d=0.25):
    c.setLineWidth(d * mm)
    fill(col or snow)
    c.setStrokeColor(HexColor(stroke or snow))
    c.roundRect(
        x * mm,
        y(t + h),
        w * mm,
        h * mm,
        r * mm,
        stroke=int(bool(stroke)),
        fill=int(bool(col)),
    )


def dot(x, t, r, col=accent):
    fill(col)
    c.circle(x * mm, y(t), r * mm, fill=1, stroke=0)


def tx(x, t, s, sz=10, f="body", col=ink, align="left"):
    fill(col)
    c.setFont(f, sz)
    {"left": c.drawString, "center": c.drawCentredString, "right": c.drawRightString}[
        align
    ](x * mm, y(t), s)


def para(x, t, s, w, sz=10, col=mute, leading=5):
    for row in simpleSplit(s, "body", sz, w * mm):
        tx(x, t, row, sz, "body", col)
        t += leading
    return t


def photo(name, x, t, w):
    h = w * 810 / 920
    c.drawImage(
        str(DOC / "views" / (name + ".png")),
        x * mm,
        y(t + h),
        w * mm,
        h * mm,
        mask="auto",
    )


def header(n, section, title):
    rect(14, 12, 3, 3, 0.6, accent)
    tx(20, 14.8, "MECH2X     /     ORBIT ONE     /     C1", 10, "bold")
    tx(282, 14.8, section.upper(), 9, "mono", mute, "right")
    line(14, 20, 283, 20)
    tx(14, 33, title, 23, "bold")
    line(14, 193, 283, 193)
    tx(
        14,
        200,
        "C1   /   ENGINEERING STUDY     •     ALL DIMENSIONS IN mm     •     VERIFY BEFORE FABRICATION",
        8,
        "mono",
        mute,
    )
    tx(283, 200, "%02d  /  06" % n, 8, "mono", ink, "right")


def dim(x, t, end, d, txt, vertical=False):
    if vertical:
        line(x, t, x, end, accent)
        for k in (t, end):
            line(x - 1, k, x + 1, k, accent)
        c.saveState()
        c.translate((x - 1.55) * mm, y((t + end) / 2))
        c.rotate(90)
        c.setFont("mono", 8)
        fill(accent)
        c.drawCentredString(0, 0, txt)
        c.restoreState()
    else:
        line(x, t, end, t, accent)
        for k in (x, end):
            line(k, t - 1, k, t + 1, accent)
        tx((x + end) / 2, t - 1.6, txt, 8, "mono", accent, "center")


def caption(x, t, txt):
    tx(x, t, txt, 9, "bold", accent)


def link(x, t, label, url):
    tx(x, t, label, 9, "bold", deep)
    c.linkURL(
        url,
        (
            x * mm,
            y(t + 1),
            (x + pdfmetrics.stringWidth(label, "bold", 9) / mm) * mm,
            y(t - 4),
        ),
        relative=0,
    )


header(1, "System assembly", "A controller that travels with the display")
rect(14, 41, 119, 145, 5, paper)
photo("explode", -5, 44, 157)
tx(20, 50, "01–07", 8, "mono", mute)
tx(147, 49, "Orbit One  /  custom build", 16, "bold")
para(
    147,
    57,
    "One removable capsule carries the display, software and battery. A passive carrier holds the strap. A second carrier connects to a robot through five springs.",
    131,
    10.5,
)
rows = [
    (
        "Cover glass",
        "39 × 47 × 0.8",
        "Dark border, optical bond and adhesive perimeter.",
    ),
    (
        "Touch AMOLED",
        "30.6 × 37.99 × 0.78",
        "GL178AMC02B candidate with a folded display flex.",
    ),
    (
        "Frame and side key",
        "40 × 48 × 11.6",
        "USB, mic, speaker vents, side key and board shelf.",
    ),
    ("Main board", "35 × 41 × 1", "ESP32-S3, speaker, microphone, timing and power."),
    (
        "Cell envelope",
        "23 × 29 × 4.1",
        "Pack, protection, insulation and harness reservations.",
    ),
    (
        "Rear assembly",
        "40 × 48 × 1.5",
        "Recessed board, gold contacts, side keyway and flex.",
    ),
    (
        "Wrist carrier",
        "44.8 × 52.8 × 5.8",
        "Body only. The strap, lugs and fork stay on the wrist.",
    ),
]
for i, (n, d, s) in enumerate(rows):
    t = 82 + i * 15.4
    line(147, t - 6, 283, t - 6)
    tx(147, t, str(i + 1).zfill(2), 9, "mono", accent)
    tx(157, t, n, 11, "bold")
    tx(283, t, d, 9, "mono", mute, "right")
    tx(157, t + 5.4, s, 9.6, "body", mute)
c.showPage()

header(2, "M01   /   Mechanical envelope", "Capsule, wrist fit and stack height")
caption(16, 44, "FRONT    /    2:1")
caption(125, 44, "RIGHT SIDE    /    2:1")
caption(184, 44, "WRIST CHECK    /    1:1")
# 2:1 capsule and active area
rect(23, 58, 80, 96, 20, paper, ink, 0.4)
rect(24, 59, 78, 94, 19, None, mute)
rect(34.3, 71.06, 57.4, 69.88, 11, snow, ink)
rect(103, 85.2, 2.42, 9.3, 1, accent)
tx(63, 101, "ACTIVE AREA", 9, "mono", mute, "center")
tx(63, 109, "28.7 × 34.94", 12, "bold", ink, "center")
tx(63, 116, "368 × 448 pixels", 9, "body", mute, "center")
dim(23, 54, 103, 0, "40.0")
dim(19, 58, 154, 0, "48.0", True)
tx(23, 162, "Shell R10     /     key projects 1.2", 8.5, "mono", mute)
# Side view, screen to the right, 12 o'clock at top
rect(127, 58, 27.8, 96, 1.4, paper, ink, 0.4)
for x in [130, 153.2]:
    line(x, 58, x, 154, mute)
rect(130, 58, 3.3, 4.2, 0, snow, ink)
rect(130, 149.8, 3.3, 4.2, 0, snow, ink)
rect(142.3, 111.2, 7.5, 20, 1.3, snow, ink)
rect(142.94, 85.35, 3.96, 9.3, 0.9, accent)
for i in range(7):
    dot(150.7, 106 - (3.9 + i * 1.35) * 2, 0.92, ink)
dim(127, 54, 154.8, 0, "13.9")
tx(122, 162, "USB relief 10 × 3.75", 8.5, "mono", mute)
rect(192.6, 53, 44.8, 52.8, 12.4, paper, ink)
rect(195, 55.4, 40, 48, 10, snow, ink)
for a in (-1, 1):
    for b in (-1, 1):
        rect(215 + a * 12.9 - 1.6, 79.4 + b * 27.6 - 4.05, 3.2, 8.1, 1, None, ink)
rect(237.65, 55.1, 2.3, 48.6, 0.85, accent)
tx(215, 81, "40 × 48", 10, "mono", ink, "center")
dim(244, 47.75, 111.05, 0, "63.3 lug span", True)
para(
    250,
    59,
    "Wrist carrier fits a nominal 22 mm band. Overall thickness on the wrist is 15.5 mm.",
    32,
    9.4,
)
para(250, 95, "Check the length across your wrist before printing.", 32, 9.4)
caption(184, 122, "STACK DATUM    /    REAR FACE = 0")
for i, (a, b) in enumerate(
    [
        ("0–1.5", "Rear and contact board"),
        ("2.0–6.1", "Cell pocket"),
        ("6.9–7.9", "Main PCB"),
        ("7.9–11.3", "Tallest module allowance"),
        ("12.12–12.90", "AMOLED"),
        ("13.1–13.9", "Cover glass"),
    ]
):
    tx(184, 130 + i * 6, a, 9, "mono")
    tx(218, 130 + i * 6, b, 9, "body", mute)
line(14, 170, 283, 170)
para(
    15,
    178,
    "Print at 100% with scaling disabled. Measure the line on the right before using the 1:1 wrist template. The dimensions shown are nominal fit targets. Confirm the cell, antenna height and display bend radius.",
    180,
    9.8,
)
dim(221, 182, 271, 0, "50 mm check")
c.showPage()

header(3, "M02   /   Retention", "Release, align and seat the capsule")
for i, (img, n, s) in enumerate(
    [
        (
            "lift",
            "01   Withdraw and lift",
            "Stop the program and turn off the robot. Pull the wrist fork 45 mm to the right, then lift the entire capsule.",
        ),
        (
            "landing",
            "02   Align the key",
            "Pull the robot fork out. Align the left recess with the lug at Y +8. Lower vertically so the contact pads meet the springs.",
        ),
        (
            "locked",
            "03   Capture and check",
            "Slide the fork back over both end ledges. Verify seating, power the bench controller and check its MX1 identity.",
        ),
    ]
):
    x = 14 + i * 91.5
    rect(x, 42, 86, 67, 4, paper)
    photo(img, x + 5, 42.5, 76)
    tx(x, 118, n, 12.5, "bold")
    para(x, 125, s, 84, 10.1)
line(14, 146, 283, 146)
for i, (label, desc) in enumerate(
    [
        (
            "Pocket clearance",
            "40.7 × 48.7 opening, R10.35. The nominal gap is 0.35 on each side. The key must block a reversed core.",
        ),
        (
            "Fork clearance",
            "Two 1.70 × 1.05 blades enter 2.30 × 1.65 slots. Check for 0.30 play on each face. The fork is a loose bench part.",
        ),
        (
            "Before any motion",
            "Add a positive detent, verify pull-out force and vibration, and provide local body interlocks. The fit gauge cannot qualify a moving robot.",
        ),
    ]
):
    x = 14 + i * 91.5
    caption(x, 155, label.upper())
    para(x, 163, desc, 82, 10.1)
c.showPage()

header(4, "E01   /   Data only", "Robot socket and five-contact interface")
caption(15, 46, "SOCKET TOP   /   2:1")
caption(140, 46, "CONTACT MAP   /   FRONT DATUM")
cx, cy = 67, 111


def xy(x0, y0):
    return cx + 2 * x0, cy - 2 * y0


rect(cx - 44.8, cy - 52.8, 89.6, 105.6, 24.8, paper, ink, 0.4)
rect(cx - 40.7, cy - 48.7, 81.4, 97.4, 20.7, snow, mute)
rect(cx - 22, cy - 22, 44, 44, 4, None, mute)
rect(cx - 40.7, cy - 19.8, 2.15, 7.6, 0.4, accent)
for _, a, b in channels():
    xx, yy = xy(a, b)
    dot(xx, yy, 5.1, faint)
    dot(xx, yy, 3, snow)
for i, n, x0, y0 in CONTACTS:
    xx, yy = xy(x0, y0)
    dot(xx, yy, 2.5, accent if i <= 5 else faint)
    tx(xx, yy + 1, str(i), 7, "bold", snow, "center")
dim(cx - 28, 55, cx + 28, 0, "28.0")
dim(18, cy - 38, cy + 38, 0, "38.0", True)
tx(cx, 174, "4 × Ø3.0 through   /   Ø5.1 × 1.65 seat", 8.9, "mono", mute, "center")
tx(cx, 181, "44.8 × 52.8 × 7.7 housing", 8.9, "mono", mute, "center")
for row in range(9):
    t = 56 + row * 8.4
    line(140, t + 2.8, 283, t + 2.8)
    cells = (
        ["#", "Core", "X", "Y", "Body"]
        if row == 0
        else [
            str(row),
            CONTACTS[row - 1][1],
            "%+.2f" % CONTACTS[row - 1][2],
            "%+.2f" % CONTACTS[row - 1][3],
            [
                "Ground",
                "UART RX",
                "UART TX",
                "Ground",
                "Strap to ground",
                "Open",
                "Open",
                "Open",
            ][row - 1],
        ]
    )
    for x, cell in zip([140, 151, 191, 217, 247], cells):
        tx(x, t, cell, 9.5, "bold" if row == 0 else "mono", ink if row == 0 else mute)
para(
    140,
    136,
    "X points right, Y points to 12 o’clock when viewed through the screen. Mirror X for a direct rear view. Eight Ø2.50 lands lie on a Ø13.80 circle. Only positions 1–5 get robot springs.",
    142,
    10,
)
para(
    140,
    155,
    "Allow 2.60 from the robot PCB top to the seated lands. Verify stroke over the full tolerance stack and 0.30 fork lift. Leave wire and solder clearance below the carrier.",
    142,
    10,
)
para(
    140,
    174,
    "MX1 uses 3.3 V UART at 115200 baud. Keep power off during changes. There is no VBUS or battery connection through the dock.",
    142,
    10,
)
c.showPage()

header(5, "E02   /   Four-layer placement", "Main board and interface allocation")
caption(16, 44, "PLACEMENT ENVELOPES   /   2.5:1")
k = 2.5
cx = 67
cy = 110
rect(cx - 17.5 * k, cy - 20.5 * k, 35 * k, 41 * k, 7.5 * k, deep)
for ref, name, x1, y1, w, h, t in PARTS:
    color = snow if ref[0] in "UA" else "#BCCEC9"
    rect(
        cx + (x1 - w / 2) * k,
        cy - (y1 + h / 2) * k,
        w * k,
        h * k,
        min(0.9, k * h / 4),
        color,
    )
    tx(
        cx + x1 * k,
        cy - y1 * k + 0.78,
        ref,
        min(9, w * k * 3.5 / len(ref)),
        "bold",
        deep,
        "center",
    )
dim(cx - 17.5 * k, 55, cx + 17.5 * k, 0, "35.0")
dim(19, cy - 20.5 * k, cy + 20.5 * k, 0, "41.0", True)
tx(67, 169, "R7.5 corners    /    1.0 nominal PCB", 8.4, "mono", mute, "center")
tx(67, 177, "Component heights are allowances.", 9, "body", mute, "center")
caption(132, 44, "PIN PLAN   /   ESP32-S3-WROOM-1U")
for i, (a, b) in enumerate(
    [
        ("GPIO 4–7", "QSPI data 0–3"),
        ("11 / 12 / 8 / 13", "Clock, select, reset, tearing signal"),
        ("15 / 14", "I²C SDA and SCL"),
        ("38 / 9", "Touch interrupt and reset"),
        ("19 / 20", "USB D– and D+"),
        ("41 / 18", "Audio bit clock and word select"),
        ("40 / 42 / 16", "Speaker data, mic data, amp enable"),
        ("43 / 44", "UART TX and RX"),
        ("21 / 2 / 0", "Seat detect, user key, boot strap"),
    ]
):
    t = 53 + i * 8
    tx(132, t, a, 9.6, "mono", deep)
    tx(184, t, b, 10)
    line(132, t + 2.6, 283, t + 2.6)
caption(132, 131, "ROUTING ORDER")
para(
    132,
    139,
    "L1 components and fast signals, L2 continuous ground, L3 power, L4 slow signals and ground. Confirm the stack with the fabricator. Route USB as a 90-ohm differential pair, then QSPI, audio and dock lines.",
    149,
    10.2,
)
para(
    132,
    162,
    "The panel power rails, flex pinout and RF keep-out are unresolved. The custom board needs its own driver configuration. The current firmware targets a different display and audio path.",
    149,
    10.2,
)
c.showPage()

header(6, "Build decisions", "Spend in stages")
for i, (n, cost, desc) in enumerate(
    [
        (
            "01    Fit test",
            "$2–8",
            "Print one gauge, a wrist carrier, a socket and two forks. Use the actual strap. Check the USB plug, reverse key, blade clearance and contact alignment.",
        ),
        (
            "02    Bench link",
            "$10–30",
            "Validate the five connections with a 3.3 V UART emulator. Budget assumes existing development boards. Price spring samples and small boards before ordering.",
        ),
        (
            "03    Custom core",
            "$65–150+",
            "First-unit allowance for electronics, board fabrication and enclosure. Panel minimum quantities, assembly, shipping and rework can dominate the cost.",
        ),
    ]
):
    x = 14 + i * 91.5
    rect(x, 41, 86, 61, 3.5, paper)
    tx(x + 5, 51, n, 12, "bold")
    tx(x + 5, 64, cost, 18, "bold", accent)
    para(x + 5, 72, desc, 76, 9.6, leading=4.6)
caption(14, 113, "LOWER-COST SHORTCUT")
para(
    14,
    121,
    "Waveshare’s 2.06-inch ESP32-S3 watch was listed at $29.99–31.99. It has the closest features and existing firmware in this project. Use its own 42 × 50.8 × 13.6 case and a separate carrier.",
    126,
    10.1,
)
link(
    14,
    145,
    "Waveshare board and specifications",
    "https://www.waveshare.com/product/esp32-s3-touch-amoled-2.06.htm",
)
caption(154, 113, "OPEN HARDWARE REFERENCE")
para(
    154,
    121,
    "SQFMI publishes Watchy hardware files and KiCad sources. Its e-paper display, buttons and audio limitations make it a useful layout reference. Substituting it would change the interface.",
    126,
    10.1,
)
link(
    154,
    145,
    "Watchy schematics and manufacturing files",
    "https://watchy.sqfmi.com/docs/hardware/",
)
line(14, 151, 283, 151)
caption(14, 159, "PART REFERENCES AND RELEASE GATES")
link(
    14,
    167,
    "GL178AMC02B display",
    "https://lcdscreenmfg.com/product/1-78inch-amoled-display-368448-qspi-interface-smartwatch-oled-touchscreen-panel/",
)
link(
    71,
    167,
    "ESP32-S3 design guide",
    "https://docs.espressif.com/projects/esp-hardware-design-guidelines/en/latest/esp32s3/pcb-layout-design.html",
)
link(131, 167, "BQ24074 charger", "https://www.ti.com/product/BQ24074")
link(177, 167, "TPS63021 regulator", "https://www.ti.com/product/TPS63021")
link(231, 167, "MAX98357A audio", "https://www.analog.com/en/products/max98357a.html")
para(
    14,
    176,
    "Costs are estimates in USD. Verify component drawings, cell limits, RF, audio, thermal behavior and mechanical retention on hardware. The appended KiCad sheet is a logical connection plan with abstract pins. It cannot be sent for manufacture.",
    268,
    10,
)
c.showPage()
c.save()
pack = PdfWriter()
for name in ["mechanical", "interfaces"]:
    pack.append(str(DOC / (name + ".pdf")))
pack.add_metadata({"/Title": "Orbit One C1   |   Hardware review", "/Author": "MECH2X"})
pack.write(str(DOC / "Orbit-One-C1.pdf"))
shutil.copyfile(DOC / "Orbit-One-C1.pdf", PUBLIC / "orbit-c1.pdf")
