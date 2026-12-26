"""glTF units are metres. Preserve all Blender transforms under a single root."""

import struct, json
from layout import CAD

p = CAD / "Orbit-W1.glb"
s = p.read_bytes()
n = struct.unpack_from("<I", s, 12)[0]
data = json.loads(s[20 : 20 + n])
if data["nodes"][-1]["name"] != "W1_metric":
    data["nodes"].append(
        {
            "name": "W1_metric",
            "scale": [0.001] * 3,
            "children": data["scenes"][0]["nodes"],
        }
    )
    data["scenes"][0]["nodes"] = [len(data["nodes"]) - 1]
    m = json.dumps(data, separators=(",", ":")).encode()
    m += b" " * (-len(m) % 4)
    p.write_bytes(
        s[:8]
        + struct.pack("<II", len(s) + len(m) - n, len(m))
        + b"JSON"
        + m
        + s[20 + n :]
    )
