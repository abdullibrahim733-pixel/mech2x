"""Inspect the actual KiCad exports and create the two assembly data files."""

from layout import *
import csv, zipfile, re

fab = QUOTE / "layers"
drills = sorted(fab.glob("*.drl"))
assert len(drills) == 2
for f in drills:
    d = f.read_text()
    pts = {(float(x), float(y)) for x, y in re.findall(r"^X([.\d]+)Y([.\d]+)", d, re.M)}
    expected = (
        MOUNTS
        if "NPTH" in f.name
        else [(a, b) for a in [-4, 4] for b in [-3.25, 3.25]] + [(-8.2, 0)]
    )
    assert pts == {(round(x + 12, 5), round(y + 12, 5)) for x, y in expected}, (f, pts)
    assert ("C2.300" if "NPTH" in f.name else "C0.400") in d
with zipfile.ZipFile(QUOTE / "W1-Gerber-Drill.zip", "w", zipfile.ZIP_DEFLATED) as out:
    files = sorted(f for f in fab.iterdir() if f.suffix != ".gbrjob")
    assert len(files) == 10, files
    for f in files:
        out.write(f, f.name)


def write(name, rows):
    with (QUOTE / name).open("w", newline="") as f:
        csv.writer(f).writerows(rows)


pos = list(csv.DictReader((ROOT / "checks" / "kicad.csv").open()))
assert {p["Ref"] for p in pos} == {"D1", "D2", "R1", "R2"}
cpl = [["Designator", "Mid X", "Mid Y", "Layer", "Rotation"]]
for p in pos:
    x, y = map(float, (p["PosX"], p["PosY"]))
    assert (x - 12, y - 12) == ITEMS[p["Ref"]][2:4]
    assert p["Side"] == "top" and float(p["Rot"]) == 0
    cpl.append([p["Ref"], f"{x}mm", f"{y}mm", "Top", 0])
write("W1-CPL.csv", cpl)
write(
    "W1-BOM.csv",
    [
        [
            "Comment",
            "Designator",
            "Footprint",
            "LCSC Part #",
            "Manufacturer",
            "Manufacturer Part Number",
            "Qty per PCB",
        ],
        ["470R 1% 125mW", "R1,R2", "0805", "C17710", "UNI-ROYAL", "0805W8F4700T5E", 2],
        [
            "PESD3V3U1UA",
            "D1,D2",
            "SOD-323",
            "C403915",
            "Nexperia",
            "PESD3V3U1UA,115",
            2,
        ],
    ],
)
write(
    "W1-manual.csv",
    [
        ["Applies to", "Reference", "Qty", "Item", "Process"],
        [
            "Robot only",
            "P1 P2 P3 P4",
            4,
            "Mill-Max 0900-0-15-20-76-14-11-0",
            "Hand fit upright after SMT inspection. No paste.",
        ],
        [
            "Watch only",
            "P1 P2 P3 P4",
            0,
            "Leave top empty",
            "Keep back ENIG free of solder and flux.",
        ],
        [
            "Both boards",
            "J1",
            3,
            "Insulated fine flexible leads per board",
            "Hand solder top A G B. No power wire.",
        ],
    ],
)
print("Validated 4 placement centres, 4 mounting holes, 5 plated vias and 10 files.")
