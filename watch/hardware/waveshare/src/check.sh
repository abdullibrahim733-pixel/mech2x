#!/bin/bash
set -eu
cd "$(dirname "$0")/.."
python3 src/board.py
kicad-cli sch export pdf "$PWD"/pcb/Orbit-W1.kicad_sch -o docs/Schematic.pdf
kicad-cli sch erc --exit-code-violations "$PWD"/pcb/Orbit-W1.kicad_sch -o checks/erc.txt
kicad-cli pcb drc --exit-code-violations --schematic-parity "$PWD"/pcb/Orbit-W1.kicad_pcb -o checks/drc.txt
mkdir -p quote/layers
pcb=pcb/Orbit-W1.kicad_pcb
kicad-cli pcb export gerbers --use-drill-file-origin -l F.Cu,B.Cu,F.Mask,B.Mask,F.Silkscreen,B.Silkscreen,F.Paste,Edge.Cuts -o quote/layers/ "$pcb"
kicad-cli pcb export drill --excellon-separate-th --drill-origin plot -o quote/layers/ "$pcb"
kicad-cli pcb export pos --format csv --units mm --smd-only --use-drill-file-origin "$pcb" -o checks/kicad.csv
python3 src/quote.py
for side in top bottom; do
 if [ "$side" = top ]; then label=front; else label=back; fi
 kicad-cli pcb render --width 800 --height 800 --side "$side" -o docs/W1-$label.png "$pcb"
done
