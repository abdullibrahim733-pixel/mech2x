"""Export kinetic product studies from the original MECH2X Blender models."""

from pathlib import Path

here = Path(__file__).resolve().parent
root = here.parents[2]
source = root / "watch/hardware/render.py"
exec(
    compile(source.read_text().split("for item in sys.argv")[0], str(source), "exec"),
    globals(),
)
out = here.parent / "assets"
for name, builder in [("arm", arm), ("rover", rover)]:
    b.ops.object.select_all(action="SELECT")
    b.ops.object.delete()
    builder()
    if name == "rover":
        # Independent tyre lugs
        for i in [-1, 1]:
            for j in [-1, 1]:
                for q in range(32):
                    t = 2 * pi * q / 32
                    box(
                        (i * 10 + 5.97 * sin(t), j * 8.2, 6 + 5.97 * cos(t)),
                        (0.75, 4.65, 0.28),
                        dark,
                        0.1,
                        q * 360 / 32,
                    )
        for side in [-1, 1]:
            for j in range(6):
                box(
                    (-8 + j * 1.7, 7.01 * side, 11.95),
                    (0.65, 0.17, 1.85),
                    rim,
                    0.07,
                    -18,
                )
    if name == "arm":
        for x, z, r, d in [
            (-7, 10, 5.7, 8),
            (-16, 27, 5.45, 8),
            (6, 35, 4.55, 7),
            (14, 25, 3.66, 5.9),
        ]:
            for s in (-1, 1):
                for i in range(8):
                    t = i * pi / 4
                    cyl(
                        (x + r * 0.71 * cos(t), s * d * 0.57, z + r * 0.71 * sin(t)),
                        0.16,
                        0.15,
                        alloy,
                        0.02,
                        1,
                        12,
                    )
        for i in range(20):
            t = i * pi / 10
            cyl((-7 + 8.9 * cos(t), 8.9 * sin(t), 3.31), 0.19, 0.11, dark, 0.04, 2, 16)
    for obj in list(b.data.objects):
        if obj.type != "MESH":
            continue
        x, y, z = obj.location
        if name == "arm":
            obj["joint"] = (
                "wrist"
                if x > 9
                else "elbow"
                if x > -6
                else "base"
                if z < 8
                else "shoulder"
            )
        else:
            obj["joint"] = (
                f"wheel_{10 if x > 0 else -10}_{1 if y > 0 else -1}"
                if z <= 9 and abs(y) > 7.9
                else "chassis"
            )
    for m in b.data.materials:
        if m.node_tree:
            shader = m.node_tree.nodes.get("Principled BSDF")
            if shader:
                for link0 in list(shader.inputs["Normal"].links):
                    m.node_tree.links.remove(link0)
    b.ops.export_scene.gltf(
        filepath=str(out / (name + ".glb")),
        export_format="GLB",
        export_extras=True,
        export_apply=True,
        export_animations=False,
    )
