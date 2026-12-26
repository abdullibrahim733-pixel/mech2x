"""Orbit One C1. Front view, +Y to 12 o'clock, +Z toward glass. Units mm."""

from pathlib import Path
from math import pi, cos, sin

ROOT = Path(__file__).resolve().parents[1]
CAD, PCB, DOC = ROOT / "cad", ROOT / "pcb", ROOT / "docs"
PUBLIC = ROOT.parents[1] / "console" / "public"
# Rear contact positions in the core frame. To machine from the rear, mirror X.
CONTACTS = [
    (i + 1, net, round(6.9 * sin(i * pi / 4), 5), round(6.9 * cos(i * pi / 4), 5))
    for i, net in enumerate(
        ("GND", "CORE_TX", "CORE_RX", "GND", "SEAT_N", "NC6", "NC7", "NC8")
    )
]
# ref, block, x,y, width, height, height above PCB. Envelopes only.
PARTS = [
    ("U1", "ESP32-S3-WROOM-1U", -6, 5.1, 18, 19.2, 3.4),
    ("ANT1", "FPC antenna", 0, 18.3, 22, 3, 0.35),
    ("SP1", "8 ohm speaker", 10.6, 8.2, 8, 14, 3.1),
    ("J1", "USB-C", 14.1, -7.6, 7.8, 9, 3.25),
    ("J2", "Display flex", 0, -17.6, 14, 3, 1.25),
    ("J3", "Battery + NTC", -11.3, -16.2, 6, 3.6, 1.7),
    ("J4", "Dock flex", 11.2, -16.1, 6.6, 3.2, 1.35),
    ("U2", "BQ24074", -7.9, -9, 3.5, 3.5, 1),
    ("U3", "TPS63021", -2.8, -9, 3, 4, 1.1),
    ("L1", "Inductor", 1.1, -9, 3, 3, 1.8),
    ("U4", "MAX98357A", 6, -3.9, 3.2, 3.2, 1.2),
    ("U5", "PCF85063A", 6, -10, 3, 4, 1.2),
    ("Y1", "32.768 kHz", 6, -13.5, 3.2, 1.5, 0.9),
    ("MIC1", "I2S MEMS", -13.7, -9.1, 4.2, 3.3, 1.25),
    ("U6", "Panel bias", -3.5, -13.6, 4.6, 2.4, 1.25),
    ("D1", "USB ESD", 10.1, -1.25, 3, 1.5, 0.7),
    ("D2", "UART ESD", 14.1, -13.4, 2.4, 1.2, 0.7),
    ("SW1", "User key", 16.45, 8, 1.8, 4, 1.8),
]


def channels():
    return [(n, x, y) for n in [1, -1] for x in [-14, 14] for y in [n * 19]]
