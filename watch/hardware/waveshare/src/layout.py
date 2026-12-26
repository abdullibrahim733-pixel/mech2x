"""Shared PCB coordinates in mm, +Y to twelve as viewed from above glass."""

from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
NAME = "Orbit-W1"
PCB = ROOT / "pcb"
QUOTE = ROOT / "quote"
CAD = ROOT / "cad"
PINS = [(-4, 5.5), (-4, -5.5), (4, 5.5), (4, -5.5)]
MOUNTS = [(x, y) for x in [-8, 8] for y in [-9, 9]]
RSEP = 0.95
DSEP = 1.17
ITEMS = {
    "J1": ("Wire", "UART_3V3", -10.3, 0, ["A", "GND", "B"]),
    "R1": ("R0805", "470R", -7, 5.5, ["A", "LINK_A"]),
    "R2": ("R0805", "470R", -7, -5.5, ["B", "LINK_B"]),
    "D1": ("SOD323", "PESD3V3U1UA", 0, 5.5, ["LINK_A", "GND"]),
    "D2": ("SOD323", "PESD3V3U1UA", 0, -5.5, ["LINK_B", "GND"]),
    **{
        f"P{i + 1}": ("Mate", "CONTACT", x, y, [["LINK_A", "LINK_B", "GND", "GND"][i]])
        for i, (x, y) in enumerate(PINS)
    },
}
