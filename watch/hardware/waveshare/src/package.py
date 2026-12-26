"""Package the reviewed design separately from the minimal vendor request."""

from layout import *
import zipfile

dest = ROOT.parents[2]


def archive(name, items):
    with zipfile.ZipFile(dest / name, "w", zipfile.ZIP_DEFLATED, compresslevel=7) as z:
        for path, key in items:
            z.write(path, key)
    with zipfile.ZipFile(dest / name) as z:
        assert z.testzip() is None
        print(name, len(z.namelist()), "entries verified")


archive(
    "Orbit-W1-RFQ.zip",
    [(p, p.name) for p in sorted(QUOTE.iterdir()) if p.is_file()]
    + [
        (ROOT / "docs" / v, v) for v in ["Schematic.pdf", "W1-front.png", "W1-back.png"]
    ],
)
archive(
    "Orbit-W1-Waveshare.zip",
    [
        (p, "Orbit-W1/" + str(p.relative_to(ROOT)))
        for p in sorted(ROOT.rglob("*"))
        if p.is_file()
        and "__pycache__" not in p.parts
        and ".ruff_cache" not in p.parts
        and p.name != "mesh.json"
        and p.suffix not in [".kicad_prl", ".blend1", ".bak"]
    ],
)
