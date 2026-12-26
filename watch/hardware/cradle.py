# /// script
# requires-python = ">=3.11"
# dependencies = ["manifold3d==4.0.0", "trimesh==5.2.6", "numpy"]
# ///
"""Run with uv run watch/hardware/cradle.py. All dimensions are millimetres."""

import manifold3d as m
import trimesh
from pathlib import Path

# Nominal Waveshare 2.06 housing, no straps. Tune after a fit print.
width, length, clearance = 42.0, 50.8, 0.55
floor, wall, rise = 3.0, 2.5, 7.0
w = width + 2 * clearance
h = length + 2 * clearance


def rect(x, y, r):
    return m.CrossSection.square((x - 2 * r, y - 2 * r), center=True).offset(
        r, quality=72
    )


# Screw tabs at the ends keep all screw heads outside the case envelope.
base = rect(49, 69, 7)
for x in [-16, 16]:
    for y in [-30.5, 30.5]:
        base -= m.CrossSection.circle(1.75, 48).translate((x, y))
# Central window gives access to the back of the housing.
base -= rect(26, 34.8, 5)
# Two separate end rails. Leave the entire middle 34 mm of BOTH sides open.
rails = rect(w + 2 * wall, h + 2 * wall, 10 + wall) - rect(w, h, 10)
rails -= m.CrossSection.square((60, 34), center=True)
rails -= m.CrossSection.square((12, 62), center=True)
solid = base.extrude(floor) + rails.extrude(rise).translate((0, 0, floor))
mesh = solid.to_mesh()
part = trimesh.Trimesh(mesh.vert_properties[:, :3], mesh.tri_verts)
assert part.is_watertight and part.is_volume and len(solid.decompose()) == 1
assert solid.status() == m.Error.NoError
print(f"Size {part.extents} mm. Solid volume {part.volume / 1000:.2f} cm³.")
part.export(Path(__file__).with_name("orbit-tray.stl"))
