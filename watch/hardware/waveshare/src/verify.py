"""Check exported B-reps, watertight STL, GLB dimensions and order files."""

from layout import *
import trimesh as tm, cadquery as cq, json

report = {}
for path in sorted(CAD.glob("*.stl")):
    m = tm.load(path)
    s = cq.importers.importStep(str(path.with_suffix(".step"))).val()
    assert s.isValid() and m.is_volume and m.is_watertight and m.body_count == 1, (
        path.name
    )
    assert abs(m.volume / s.Volume() - 1) < 0.005
    report[path.stem] = {
        "mm": m.extents.round(3).tolist(),
        "watertight": True,
        "solid": True,
    }
for tag in ["Wrist", "Robot"]:
    s = cq.importers.importStep(str(CAD / f"W1-{tag}.step")).val()
    assert s.isValid()
    report[tag] = {"solids": len(s.Solids()), "height": round(s.BoundingBox().zlen, 3)}
scene = tm.load(CAD / "Orbit-W1.glb")
assert 0.16 < scene.extents.max() < 0.23, scene.extents
report["glTF metres"] = scene.extents.round(4).tolist()
(ROOT / "checks" / "solids.json").write_text(json.dumps(report, indent=2))
print(report)
