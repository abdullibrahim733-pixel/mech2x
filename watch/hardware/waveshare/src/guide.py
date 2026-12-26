"""Build the illustrated purchase and fit review, preserving the KiCad vector sheet."""

from layout import *
import io
from reportlab.lib.pagesizes import landscape, A4
from reportlab.lib.units import mm
from reportlab.pdfgen.canvas import Canvas
from reportlab.pdfbase import pdfmetrics as met
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.lib.utils import simpleSplit
from pypdf import PdfReader, PdfWriter

doc = ROOT / "docs"
for key, name in [("r", "Sans-Regular"), ("b", "Sans-Bold"), ("m", "Mono-Regular")]:
    met.registerFont(
        TTFont(key, "/usr/share/fonts/liberation/Liberation" + name + ".ttf")
    )
buf = io.BytesIO()
w, h = landscape(A4)
c = Canvas(buf, pagesize=(w, h))
ink = "#1b2226"
gray = "#545d61"
accent = "#bb430c"
rule = "#ced3d0"
light = "#f6f6f3"


def text(x, y, s, size=12, font="r", color=ink, right=False):
    c.setFont(font, size)
    c.setFillColor(color)
    assert x >= 0 and (right or x + met.stringWidth(s, font, size) < w - 12), (x, s)
    (c.drawRightString if right else c.drawString)(x, h - y, s)


def para(x, y, t, width=320, sz=12, leading=17, col=gray):
    for l in simpleSplit(t, "r", sz, width):
        text(x, y, l, sz, color=col)
        y += leading
    return y


def line(x, y, a, b, color=rule, th=0.7):
    c.setStrokeColor(color)
    c.setLineWidth(th)
    c.line(x, h - y, a, h - b)


def img(name, x, y, width, height):
    c.drawImage(
        str(doc / (name + ".png")),
        x,
        h - y - height,
        width,
        height,
        preserveAspectRatio=True,
        mask="auto",
    )


def page(i, title, desc):
    c.setFillColor(light)
    c.rect(0, 0, w, h, stroke=0, fill=1)
    text(34, 34, "M E C H 2 X    /    O R B I T   W 1", 10, "b")
    text(w - 34, 34, desc.upper(), 10, "m", accent, True)
    line(34, 47, w - 34, 47)
    text(33, 87, title, 31, "b")
    line(34, 552, w - 34, 552)
    text(
        34,
        573,
        "WAVESHARE    /    ESP32-S3-TOUCH-AMOLED-2.06      +      W1     •     BENCH PROTOTYPE     /     PHYSICAL VALIDATION PENDING",
        8.6,
        "m",
        gray,
    )
    text(w - 34, 573, f"0{i}    /    07", 9, "m", gray, True)


def info(x, y, n, t, blurb, width=317):
    text(x, y, n, 11, "m", accent)
    text(x + 30, y, t, 15, "b")
    para(x + 30, y + 19, blurb, width - 30, 11.6, 15.4)


def end():
    c.showPage()


def link(x, y, label, url):
    text(x, y, label, 11, "b", accent)
    c.linkURL(
        url, (x, h - y - 2, x + met.stringWidth(label, "b", 11), h - y + 12), relative=0
    )


page(1, "One watch, two receivers", "Design review   /   01")
img("Transfer", 34, 106, 510, 411)
text(
    34,
    535,
    "From left    /    22 mm wrist receiver    •    detachable brain    •    robot socket",
    10,
    "m",
    gray,
)
text(563, 133, "Buy the battery version", 17, "b")
para(
    563,
    158,
    "Keep the factory screen, ESP32-S3, audio, RTC, radio and USB-C. Start with the pearl wrap and try the fit before opening the case.",
    242,
)
text(563, 261, "$31.99", 28, "b")
text(563, 278, "Donor budget at upper listing price", 11, "r", gray)
text(563, 334, "$78–129", 28, "b")
para(
    563,
    353,
    "One bench prototype with five PCBs, common SMT assembly and DIY finishing. Before freight and taxes.",
    240,
    11.5,
    15,
)
line(563, 415, 804, 415)
para(
    563,
    439,
    "The full wrist assembly is 19.2 mm thick. Try the paper outline on page 3 before ordering. The finished dial is a rendering.",
    240,
    11.5,
    16,
)
link(
    563,
    531,
    "Waveshare product page  >",
    "https://www.waveshare.com/product/esp32-s3-touch-amoled-2.06.htm",
)
end()
page(2, "What moves with you", "Exploded assembly   /   02")
img("Exploded", 36, 104, 320, 438)
for i, (t, d) in enumerate(
    [
        (
            "Pearl wrap",
            "A soft ribbed shell covers the side walls. Keep the speaker, keys, microphone ports and USB-C clear.",
        ),
        (
            "Waveshare watch",
            "Remove the factory band. The board, battery and display stay together. Measure a safe path for three internal leads.",
        ),
        (
            "Bond film and upper PCB",
            "Install the top board in the sled with its flat lands facing down. The film is a template. Test the bond on a dummy.",
        ),
        (
            "Sled and orange fork",
            "The sled stays with the watch. With power off, pull the fork 44 mm to the right. Lift straight up.",
        ),
        (
            "Keyed robot receiver",
            "Match the index. Seat to the stop, then reinstall the fork. The side key rejects a 180-degree reversal in CAD.",
        ),
        (
            "Lower PCB and robot plate",
            "Four upright pins touch the watch. The plate represents a separate controller and power supply. Verify body ID before Run.",
        ),
    ]
):
    info(381, 124 + 70 * i, "0" + str(i + 1), t, d, 423)
end()
page(3, "Check the size before printing", "1 : 1   /   A4 landscape   /   mm")
para(
    34,
    113,
    "Print at actual size with scaling disabled. Check the 50 mm line first. These templates are for comparison only.",
    760,
)


def rr(x, y, a, b, r, color):
    c.setLineWidth(0.85)
    c.setStrokeColor(color)
    c.roundRect(
        x - a * mm / 2, h - y - b * mm / 2, a * mm, b * mm, r * mm, stroke=1, fill=0
    )


def hole(x, y, d, color=ink):
    c.setStrokeColor(color)
    c.circle(x, h - y, d / 2 * mm, stroke=1, fill=0)


for x, s in [
    (119, "FRONT"),
    (322, "RIGHT SIDE"),
    (508, "SOCKET"),
    (714, "PCB   /   TOP"),
]:
    text(x - 45, 150, s, 11, "m", accent)
rr(119, 249, 45.8, 54.6, 14.15, accent)
rr(119, 249, 42, 50.8, 12.5, ink)
rr(119, 249, 39.4, 48.2, 11.3, gray)
rr(322, 249, 54.6, 19.2, 2, accent)
rr(322, 249 - 2.7 * mm, 50.8, 13.6, 2, ink)
line(322 - 26 * mm, 249 + 3.8 * mm, 322 + 26 * mm, 249 + 3.8 * mm, ink)
rr(508, 249, 43.2, 52, 11.5, ink)
rr(508, 249, 38.56, 44.56, 9.28, gray)
for a in (-1, 1):
    for j in (-1, 1):
        hole(508 + a * 16 * mm, 249 + j * 19 * mm, 3.4, accent)
rr(714, 249, 24, 24, 2, ink)
for x, y in MOUNTS:
    hole(714 + x * mm, 249 - y * mm, 2.3)
for x, y in PINS:
    hole(714 + x * mm, 249 - y * mm, 2.5, accent)
for x, t, d in [
    (
        35,
        "45.8 × 54.6 cowl",
        "42 × 50.8 donor. Allow 61.2 across wrist lugs. Maximum width with fork is 47.5.",
    ),
    (
        240,
        "19.2 wrist stack",
        "13.6 donor height. The docked stack is 21.8 from robot receiver base to cowl lip.",
    ),
    (
        438,
        "32 × 38 pattern",
        "Four Ø3.4 through holes. Recess low M3 heads fully below the sled stop.",
    ),
    (
        633,
        "24 × 24 × 1.6",
        "R2 outline. Four Ø2.3 holes at ±8, ±9. Contacts at ±4, ±5.5 from board centre.",
    ),
]:
    text(x, 353, t, 14, "b")
    para(x, 375, d, 173, 11.2, 15)
line(35, 437, 805, 437)
line(37, 474, 37 + 50 * mm, 474, ink, 1.1)
for j in range(11):
    line(37 + j * 5 * mm, 474, 37 + j * 5 * mm, 474 - (11 if j % 5 == 0 else 5), ink)
text(37, 493, "50 mm calibration", 11, "m")
para(
    239,
    468,
    "Stock outline from the manufacturer. Key locations, corner profiles, bond and cable exit require a physical sample. The fork, band and contacts are W1 additions.",
    560,
    12,
    17,
)
link(
    239,
    521,
    "Manufacturer dimension drawing  >",
    "https://files.waveshare.com/wiki/ESP32-S3-Touch-AMOLED-2.06/Esp32-s3-touch-amoled-2_06_dimensions.pdf",
)
end()
page(4, "One layout for both halves", "Contact map   /   04")
img("W1-front", 36, 114, 184, 184)
img("W1-back", 246, 114, 184, 184)
text(36, 320, "Front   /   common SMT", 12, "b")
text(246, 320, "Rear   /   flat gold lands", 12, "b")
img("Contact", 36, 335, 394, 203)
info(
    462,
    122,
    "01",
    "Common assembly",
    "Fit R1 and R2 plus D1 and D2 on both front faces. Cathode marks face left, toward P1 and P2. Keep the rear clear.",
    340,
)
info(
    462,
    214,
    "02",
    "Robot board only",
    "Hand-fit four Mill-Max 0900-0 pins at P1–P4. Set a nominal 3.00 mm face gap. Verify compression and full release under load.",
    340,
)
for j, (a, d) in enumerate(
    [
        ("J1.1    A", "TP13   /   GPIO43 TX   to   robot RX"),
        ("J1.2    G", "TP4     /   common ground   /   P3 + P4"),
        ("J1.3    B", "TP6     /   GPIO44 RX   from   robot TX"),
    ]
):
    line(463, 291 + 30 * j, 804, 291 + 30 * j)
    text(463, 311 + j * 30, a, 11, "m")
    text(555, 311 + j * 30, d, 11.5)
line(463, 381, 804, 381)
para(
    463,
    404,
    "Match +Y with the glass up on both boards. Confirm pad IDs against your revision. Keep TP3, VBUS, motor power and battery leads away from this interface. No hot plugging.",
    339,
    11.6,
    16,
)
link(
    463,
    503,
    "Waveshare donor schematic  >",
    "https://files.waveshare.com/wiki/ESP32-S3-Touch-AMOLED-2.06/ESP32-S3-Touch-AMOLED-2.06.pdf",
)
link(
    463,
    527,
    "Mill-Max spring dimensions  >",
    "https://www.mill-max.com/sites/default/files/external/catalog/2021-02/023-028.pdf",
)
end()
page(5, "What the first build costs", "USD   /   one watch and one dock")
rows = [
    ("Battery watch", 31.99, 31.99, "Upper end of the published range"),
    ("Five printed pieces", 4, 12, "Own printer and fit allowance"),
    ("Band and spring bars", 4, 10, "Check 22 mm end fit"),
    ("Leads, tape, shims, screws", 3, 7, "Bench hardware"),
    ("USB-C data cable", 0, 4, "Reuse a data cable if available"),
    ("Five ENIG boards", 12, 25, "Whole lot, estimated"),
    ("SMT assembly", 10, 18, "Four parts on each of five boards"),
    ("Resistors and TVS diodes", 3, 7, "Ten of each, estimated"),
    ("Ten spring pins", 6.57, 6.57, "DigiKey ten-piece tier, fit four"),
    ("3.3 V UART adapter", 3, 7, "USB bench emulator"),
]
total = [round(sum(r[i] for r in rows), 2) for i in [1, 2]]
assert total == [77.56, 128.56]
for x, s in [(34, "PURCHASE"), (250, "LOW"), (320, "HIGH"), (356, "BASIS")]:
    text(x, 118, s, 10, "m", gray, x in (250, 320))
for j, (label, lo, hi, note) in enumerate(
    rows
    + [
        ("Bench subtotal", *total, "Before freight and tax"),
        ("Local labour reserve", 15, 50, "Optional fine soldering"),
        ("Freight reserve", 20, 60, "Illustrative, depends on route"),
        ("With both reserves", 112.56, 238.56, "Before duties and taxes"),
    ]
):
    y = 143 + j * 27
    line(34, y - 16, 556, y - 16)
    font = "b" if j in [10, 13] else "r"
    text(34, y, label, 11.6, font)
    for x, n in [(250, lo), (320, hi)]:
        text(x, y, f"{n:.2f}", 11.6, font, ink, True)
    text(356, y, note, 10.7, font, gray)
text(
    34,
    533,
    "Planning allowances unless identified as published pricing. No orders placed.",
    10.5,
    "r",
    gray,
)
for i, (t, d) in enumerate(
    [
        (
            "$42.99–64.99",
            "Try the unopened watch and fit parts first. This covers the first five rows.",
        ),
        (
            "$67.56–110.56",
            "Do all assembly yourself to remove the factory SMT charge. Tools are extra.",
        ),
        (
            "What remains",
            "The physical robot, custom rear cover, outsourced printing and any rework need separate quotes.",
        ),
    ]
):
    text(586, 145 + i * 122, t, 17, "b")
    para(586, 169 + i * 122, d, 214, 11.8, 16.5)
link(
    586,
    504,
    "DigiKey spring pricing  >",
    "https://www.digikey.com/en/products/detail/mill-max-manufacturing-corp/0900-0-15-20-76-14-11-0/663496",
)
link(
    586,
    526,
    "Battery option reference  >",
    "https://openelab.io/products/waveshare-esp32-s3-amoled-watch",
)
end()
page(6, "Request a comparable quote", "Suppliers   /   06")
for i, (label, url, note) in enumerate(
    [
        (
            "JLCPCB   /   economic SMT",
            "https://jlcpcb.com/help/article/pcb-assembly-price",
            "Green 1.6 mm ENIG. Setup $8.18, stencil $1.53 and 40 joints at $0.0016 give $9.77 before other fees, boards, parts and delivery.",
        ),
        (
            "PCBWay   /   turnkey",
            "https://www.pcbway.com/pcb-assembly.html",
            "Advertises $29 assembly for 20 pieces. Request a separate five-board figure, including the manual operations.",
        ),
        (
            "Elecrow   /   turnkey",
            "https://www.elecrow.com/maker/assembly/index",
            "Ask for fabrication, assembly, components, inspection and freight as separate line items.",
        ),
        (
            "JAFREX   /   Dar es Salaam",
            "https://jafrexsystems.co.tz/?p=about-us",
            "Accepts Gerbers. Confirm ENIG, plated vias, assembly and minimums. Quote required.",
        ),
        (
            "Gearbox Europlacer   /   Nairobi",
            "https://www.gearbox-europlacer.com/",
            "Regional contract assembly. Confirm sample quantities and price. Destination is unconfirmed.",
        ),
        (
            "TechCentrall   /   Tanzania",
            "https://techcentrall.com/pcb.php",
            "Posted TZS 500 per SMD joint implies TZS 8,000 for two boards. Ask about imported boards. Its drilling and finish limits exclude W1 fabrication.",
        ),
    ]
):
    y = 118 + 71 * i
    link(34, y, label + "  >", url)
    para(34, y + 16, note, 365, 10.9, 14)
for j, (title, t) in enumerate(
    [
        (
            "Fabrication",
            "Upload W1-Gerber-Drill.zip. Request five identical 24 mm boards, two layers, green FR-4, 1.6 mm, 1 oz copper and ENIG. Preserve the bare pads.",
        ),
        (
            "Factory population",
            "Add W1-BOM.csv and W1-CPL.csv. Ask to see component rotation and the drill report. Request a separate quote for the manual schedule.",
        ),
        (
            "First article",
            "Verify the wire exit, contact force, signal levels and a stopped-body test on the bench. Require a positive anti-slide latch before mobile use.",
        ),
        (
            "Before commissioning",
            "Never mate powered devices. The robot owns its actuators and shutdown path. W1 firmware demonstrates read-only sensor programs.",
        ),
    ]
):
    info(433, 123 + j * 100, "0" + str(j + 1), title, t, 367)
link(
    433,
    531,
    "JLCPCB finish and thickness options  >",
    "https://jlcpcb.com/capabilities/pcb-assembly-capabilities",
)
end()
c.save()
out = PdfWriter()
for src in [PdfReader(io.BytesIO(buf.getvalue())), PdfReader(doc / "Schematic.pdf")]:
    for p in src.pages:
        out.add_page(p)
for j, label in enumerate(
    [
        "Overview",
        "Exploded view",
        "Actual-size outline",
        "Assembly map",
        "Costs",
        "Suppliers",
        "KiCad schematic",
    ]
):
    out.add_outline_item(title=label, page_number=j)
out.add_metadata({"/Title": "MECH2X   /   Orbit W1     •     Waveshare retrofit"})
out.write(doc / "Orbit-W1.pdf")
assert len(PdfReader(doc / "Orbit-W1.pdf").pages) == 7
