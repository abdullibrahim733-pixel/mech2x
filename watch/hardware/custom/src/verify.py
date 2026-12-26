"""Reopen interchange files and check printable meshes. Use the local CAD venv."""

from design import *
import trimesh, cadquery as cq
import json, csv
from pypdf import PdfReader

report = {}
for name in ["core-gauge", "robot", "wrist", "fork", "back", "midcase"]:
    mesh = trimesh.load(CAD / (name + ".stl"))
    assert mesh.is_volume and mesh.is_watertight and mesh.body_count == 1
    part = cq.importers.importStep(str(CAD / (name + ".step"))).val()
    assert part.isValid()
    assert abs(mesh.volume - part.Volume()) / part.Volume() < 0.005
    report[name] = dict(
        size=[round(float(v), 3) for v in mesh.extents], watertight=True
    )
assembly = cq.importers.importStep(str(CAD / "Orbit-C1-on-robot.step")).val()
assert assembly.isValid()
report["mounted assembly solids"] = len(assembly.Solids())
assert not json.loads((CAD / "fit-check.json").read_text())["solid intersections"]
report["review pages"] = len(PdfReader(DOC / "Orbit-One-C1.pdf").pages)
assert report["review pages"] == 7
report["logical nets"] = len(
    set(row["Net"] for row in csv.DictReader((PCB / "signals.csv").open()))
)
assert report["logical nets"] == 37
(DOC / "validation.json").write_text(json.dumps(report, indent=2))
print(report)
