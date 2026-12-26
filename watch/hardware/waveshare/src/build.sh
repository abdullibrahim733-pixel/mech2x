#!/bin/bash
set -eu
cd "$(dirname "$0")/.."
V=${CAD_PYTHON:-../../../.tools/cad/bin/python}
bash src/check.sh
"$V" src/model.py
blender -b -t 5 -P src/studio.py -- Transfer Exploded Wrist Contact
python3 src/metric.py
"$V" src/verify.py
node src/export.mjs
