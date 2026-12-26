# MECH2X / Orbit One W1

An add-on for the Waveshare ESP32-S3-Touch-AMOLED-2.06. The stock case travels with the brain. The printed watch receiver and band stay on your wrist. A second receiver stays on the robot. The four contacts carry two UART signals and two ground returns. The ESP32 handles the UI, profile and sensor loop. Each robot retains its own controller, separate power and independent safety system.

[Interactive transfer](Orbit-W1.html) · [Illustrated build and price guide](docs/Orbit-W1.pdf) · [Editable Blender animation](cad/Orbit-W1.blend) · [Robot STEP](cad/W1-Robot.step) · [Wrist STEP](cad/W1-Wrist.step) · [KiCad project](pcb/Orbit-W1.kicad_pro) · [Schematic](docs/Schematic.pdf) · [Quote instructions](quote/Read-first.txt)

![Orbit One W1 wrist to robot](docs/Transfer.png)

**Prototype for fit tests and quotations.** The CAD describes intended geometry. No donor was opened or measured, no boards were ordered and no physical or electrical tests were performed. The W1 parts are different from the smaller C1 project. The C1 carrier and pin map do not fit this watch.

## Buy in stages

1. Choose the [Waveshare 2.06 watch](https://www.waveshare.com/product/esp32-s3-touch-amoled-2.06.htm). Look for the lithium battery option. [OpenELAB](https://openelab.io/products/waveshare-esp32-s3-amoled-watch) identifies it as 31957 and lists 31958 as battery-free. Confirm the contents, delivery restrictions and stock with the seller before payment. No spare battery or charger board is needed with the battery version.
2. Back up the factory firmware. Use the [existing USB and simulator instructions](../README.md). Print the scale page from the illustrated guide at 100%. Test a dummy in the receiver first. With the watch unopened, remove the strap and check the underside recesses, keys, speaker, mics, USB plug, antenna area, temperature, band interference and comfort. The modernised dial and strap are Blender concepts. No replacement face has been flashed.
3. Only after the physical fit check, price the five identical boards. Two boards make the first pair. The other three can be spares or extra sockets with their own springs, controllers and receivers. The design uses standard FR-4 and needs no custom watch mainboard or flex.
4. Have an electronics technician confirm the exact donor revision, ground and safe cable exit with the battery isolated. No cut or drill location is defined on the stock case. Plan a separate measured replacement rear cover if there is no safe path. Do not cut a populated case, clamp the cell, route over it, pry near the cell, or energise an opened watch. Stop if service access is uncertain. USB operation remains available without opening the donor.

## First-build budget

USD planning model for one watch, one dock, one wrist receiver and bench test adapter. The amounts cover full small-order purchases. Actual freight, remote-area charges, import duty, brokerage and local labour depend on the destination. There is no delivered quote.

| Purchase | Low | High | Basis |
|---|---:|---:|---|
| Waveshare with battery | 31.99 | 31.99 | Use upper end of advertised $29.99–31.99 range |
| Five printed pieces | 4 | 12 | In-house material and one fit iteration, estimate |
| 22 mm band and bars | 4 | 10 | Standard band allowance, measure ends first |
| Wire, tape, shims and M3 hardware | 3 | 7 | Allowance |
| USB-C data cable | 0 | 4 | Reuse where possible |
| Five 1.6 mm ENIG PCBs | 12 | 25 | Estimated whole lot including finish |
| Common SMT service on five boards | 10 | 18 | Estimated setup, stencil, loading and placement |
| Ten resistors and ten TVS diodes | 3 | 7 | Estimated parts incl. small-quantity allowance |
| Ten Mill-Max spring pins | 6.57 | 6.57 | [DigiKey](https://www.digikey.com/en/products/detail/mill-max-manufacturing-corp/0900-0-15-20-76-14-11-0/663496) ten-piece tier, four fitted |
| 3.3 V logic USB-UART for bench | 3 | 7 | Allowance |
| **Prototype subtotal** | **77.56** | **128.56** | Factory fits common parts, user finishes pins and wiring |
| Optional local fine work | 15 | 50 | Provisional allowance, not a shop rate |
| Illustrative combined freight | 20 | 60 | May be higher for multiple parcels or a battery |
| **With both allowances** | **112.56** | **238.56** | Before duties and taxes |

For the unopened fit prototype, the first five rows total **$42.99–64.99**. If buying bare boards and doing all soldering, subtract the SMT service for **$67.56–110.56** before freight. With a spare assembled board and spare pins, allow $2–6 for one extra receiver print and $1–4 for wiring and fasteners. A further four pins consume $2.63 of the pack. The physical robot, any replacement rear cover, design services, tools, commercial 3D printing, VPS, software subscriptions and paid assembly retries are outside the totals.

## Where to quote

- [JLCPCB](https://jlcpcb.com/help/article/how-do-i-place-an-order) offers a $2 starting point for five basic boards. W1 needs flat ENIG lands. Select **two layers, green, 1.6 mm, ENIG, one-sided economic SMT** according to its [capability matrix](https://jlcpcb.com/capabilities/pcb-assembly-capabilities). The [fee schedule](https://jlcpcb.com/help/article/pcb-assembly-price) lists $8.18 setup, $1.53 stencil and $0.0016 per SMT joint. Five boards have 40 joints, giving about $9.77 before additional services, materials and fabrication. The [470 ohm resistor](https://jlcpcb.com/partdetail/C17710) is C17710. The [Nexperia diode](https://jlcpcb.com/partdetail/Nexperia-PESD3V3U1UA115/C403915) is C403915. Verify stock, rotation, loading fees and actual quote.
- [PCBWay](https://www.pcbway.com/pcb-assembly.html) advertises $29 prototype assembly for 20 pieces. Ask for an itemised five-board price with parts, finish, hand fitting and freight. [Elecrow](https://www.elecrow.com/maker/assembly/index) offers turnkey quotes covering fabrication, components, assembly, testing and shipping.
- **Regional examples only.** Delivery location is unconfirmed. [JAFREX Systems](https://jafrexsystems.co.tz/?p=about-us) in Dar es Salaam accepts Gerbers. Ask for ENIG, 0.40 mm plated vias, procurement and SMT capability. [Gearbox Europlacer](https://www.gearbox-europlacer.com/) in Nairobi offers contract PCBA. Ask about sample minimums. Neither publishes a verified W1 price.
- [TechCentrall Tanzania](https://techcentrall.com/pcb.php) lists TZS 500 per SMD joint. Sixteen joints on two boards give **TZS 8,000** by simple multiplication. Ask whether it accepts imported boards and can handle the separate pogo alignment and donor work. Its posted 0.8 mm drill minimum and tinned/HASL finish are unsuitable for W1 fabrication. Do not budget its single-sided rate for this board.

For bare boards submit only [W1-Gerber-Drill.zip](quote/W1-Gerber-Drill.zip). For factory SMT also submit [BOM](quote/W1-BOM.csv) and [placement list](quote/W1-CPL.csv). Send the [manual operations](quote/W1-manual.csv) separately if requesting a hand-fit quote. Ask for a DFM review and placement preview. The RFQ text is provided in [Read-first.txt](quote/Read-first.txt). No files have been shared with suppliers.

## Interface and assembly

Read [Waveshare's schematic](https://files.waveshare.com/wiki/ESP32-S3-Touch-AMOLED-2.06/ESP32-S3-Touch-AMOLED-2.06.pdf) page 1 and [pin definitions](https://docs.waveshare.com/ESP32-S3-Touch-AMOLED-2.06). The custom KiCad project covers every W1 add-on circuit. The OEM watch and the chosen robot controller remain separate. Check test point IDs against the specific hardware before soldering. The 3V3 silkscreen states logic level. **Never connect TP3, VBUS or a battery to the dock.**

| J1 on both boards | Donor signal | Contacts | Robot controller |
|---|---|---|---|
| 1, A | TP13 / GPIO43 / U0TXD | P1 | RX |
| 2, G | TP4 / ground | P3 and P4 | Common ground |
| 3, B | TP6 / GPIO44 / U0RXD | P2 | TX |

Both front faces point up toward the glass. Match the +Y marks. Each signal traverses two 470 ohm resistors, one on each PCB. D1/D2 are [PESD3V3U1UA](https://assets.nexperia.com/documents/data-sheet/PESD3V3U1UA.pdf), pin 1 cathode on the left toward the signal. The clamp parts do not provide isolation or protect against arbitrary wiring errors. Use 3.3 V logic only. Keep leads short, flexible and strain-relieved. No RS-232, 5 V, powered mating or motor current. The four [0900-0 springs](https://www.mill-max.com/sites/default/files/external/catalog/2021-02/023-028.pdf) are hand fitted to the robot only. J1 is three bare solder pads.

- Print 01 in flexible TPU and 02 through 05 in a rigid engineering polymer for bench trials. SLS nylon or carefully calibrated fine-layer PETG are candidates. Clear the horizontal slots and measure tolerances. The fork is 1.2 mm thick in a 1.55 mm slot. Check free slide and for unintended release. Fit the cosmetic cowl with a removable liner if needed. The bonding film is a nominal placeholder. Select and test a bond on a sacrificial case before use.
- Seat the watch PCB from above in the sled. Its rear lands face down through the window. Use removable edge retention away from both contact faces. The robot PCB inserts from below. Support it against the ledge with measured shims on a rigid insulating backing. Leave a separate path in the backing for the leads. Keep adhesive and solder off locating shoulders. The four board holes are datum or fixture holes. They are separate from the four M3 mount holes. Verify heads sit below the z0 stop.
- Nominal gap from the robot PCB top to the watch PCB bottom is 3.00 mm. The pin has about 3.48 mm free height and 0.99 mm total stroke. Check the assembled gap under spring load including solder, plating, play and print errors. Adjust shims and verify all contacts before applying power. No backing plate or donor feedthrough is dimensioned for a particular robot. Avoid unvalidated load, water, sweat and motion.
- Test continuity on isolated boards, track polarity and check for shorts before mating. Expect about 940 ohms through each end-to-end data path with both hosts removed. Grounds should be common. Confirm idle high levels, clocked waveform and dropout behavior with a logic analyser using two test devices before attaching a watch. Test at 115200 8N1. Ignore UART0 boot logs. The [MX1 emulator](../../../modules/README.md) announces every 500 ms and requires deliberate Run. Stop it and verify that polling stops. The protocol is for sensor tests. Never use the watch as a motor safety controller.
- Stop the program, switch both sides off, pull the orange fork 44 mm, lift vertically, line up the key, seat to the stop, refit the fork, then power up. This prototype has no anti-slide detent, secondary tether, electrical interlock or ingress rating. Validate these and fatigue before moving-body or daily wrist use.

## Rebuild and inspect

Open `Orbit-W1.html` offline with WebGL2. Play the timeline in `cad/Orbit-W1.blend` for the 180-frame transfer. The companion GLB uses metres. Blender models the strap, dial, plate, leads, grip, lighting and motion over tessellated mechanical solids. CadQuery/OpenCascade writes the original millimetre STEP solids and printable STL. This preserves analytic faces. The STEP assemblies omit cosmetic Blender details, strap and robot-specific backing. Individual printable parts are shifted to their build planes.

From this directory with KiCad 10 and its system Python, Blender 5.3, the repository npm dependencies and a Python environment with CadQuery 2.8, trimesh, ReportLab and pypdf, run the following. `build.sh` regenerates the KiCad project from source and overwrites generated CAD. Save independent edits elsewhere first.

```sh
CAD_PYTHON=../../../.tools/cad/bin/python bash src/build.sh
../../../.tools/cad/bin/python src/guide.py
node src/test.mjs
```

See [ERC](checks/erc.txt), [DRC and schematic parity](checks/drc.txt), [fit checks](checks/fit.txt) and [solid verification](checks/solids.json). The footprint and symbol libraries travel with the KiCad project. Open the project before opening a sheet. Automated checks do not validate the physical connector, tolerances, thermal behaviour, radio performance, firmware or assembly process.
