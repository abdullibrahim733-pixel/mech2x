# Orbit One C1

**Start with a $2–8 mechanical fit test.** Print a dummy capsule before ordering a display or a battery. The removable part is a self-contained watch capsule. A single brain can move between the passive strap carrier and any robot fitted with the same keyed socket. The body owns motor power, actuator limits, timing and emergency stop.

[Rotate the offline assembly](Orbit-One.html) · [Watch the 22-second transfer](docs/Orbit-One-C1.mp4) · [Open the drawings](docs/Orbit-One-C1.pdf) · [Open the robot-mounted STEP assembly](cad/Orbit-C1-on-robot.step)

![Orbit One exploded assembly](docs/exploded.png)

## What to build first

1. Print **page 2** at actual size. Check the 50 mm bar. The 40 × 48 × 13.9 mm shell grows to 15.5 mm on the wrist. The 44.8 mm wide carrier extends 63.3 mm across the lugs. Its removable fork adds 2.55 mm on the right. The side key projects 1.2 mm beyond the bare shell. Check comfort and mobility with a 22 mm band.
2. Print [one gauge](cad/core-gauge.stl), [one wrist carrier](cad/wrist.stl), [one socket](cad/robot.stl) and [two forks](cad/fork.stl). Use millimetres and print the fork flat. Start with a 0.15 mm layer height on a well-calibrated printer. Inspect supports, overhangs and slot bridging in the slicer. A thin polymer fork proves fit only. The back and midcase STLs are separate engineering mockups. Their fastening and sealing are unresolved.
3. Test the keyed fit. Nominal side clearance is 0.35 mm. The U-fork slides through slots across both ends and holds down the two ledges on the case back. Remove the fork completely before lifting the gauge. Check for binding at both blades. If there is play, measure it and adjust the parameters before adding contacts. Reverse insertion should fail on the offset key.
4. Mount the stationary robot test socket on a 28 × 38 mm hole pattern. Check four Ø3 holes with Ø5.1 × 1.65 recesses against the intended low-profile hardware. Keep a relief pocket under the central 22 mm board for protrusion, harness and solder. The robot in the viewer illustrates scale. Its chassis and arm are outside the STEP deliverable.
5. To exercise actual signals, start with a wired breakout and [the MX1 body emulator](../../../modules/README.md). Check continuity with power removed. Power the two controllers separately. Connect ground and cross 3.3 V TX/RX. Leave drives disconnected. Check each ID, stop the emulator and verify that the sensor loop stops after the 1.6 s timeout. Use a separate firmware build for the custom board.

### Release motion

Stop the program, turn off the body and pull the orange fork 45 mm to the right. Lift the capsule straight up, leaving the entire strap behind. Align the left keyway with the socket lug, lower onto the spring contacts and reinstall the socket fork. After checking seating and retention, power the bench body, check its ID and manually start the matching program. Both forks are loose pieces. The animation demonstrates the intended sequence. It does not simulate spring force or qualify a joint for motion.

**Do not use a moving robot with this prototype.** Design a positive fork detent, structural rear-to-frame fasteners, cable strain relief and an independent interlock. Test retention, drop, fatigue, polarity, contact travel and vibration with a dummy. The key prevents geometric reversal. It cannot authenticate a device. The seat line is a C1 proposal and is not monitored by the current Waveshare firmware.

## Electrical decisions

| File | Scope |
|---|---|
| [KiCad project](pcb/Orbit-C1.kicad_pro) and [logical schematic](pcb/Orbit-C1.kicad_sch) | KiCad 10. Open from this directory with the local C1 symbol library. Pins are logical ordinals, not manufacturer pad numbers. Keep the schematic separate from the independent layout studies. |
| [Main board](pcb/C1-main-placement.kicad_pcb) | Rounded four-layer Edge.Cuts and named package envelopes on User.Drawings. No component footprints or main routing yet. See [placement](pcb/placement.csv) and [signal allocation](pcb/signals.csv). |
| [Core lands](pcb/C1-lands.kicad_pcb) | Eight Ø2.50 mm lands on B.Cu. The five active lands fan out through vias to inward-facing flex pads at 1.0 mm pitch. Specify a wear-qualified finish and confirm the flex joint. |
| [Robot springs](pcb/C1-springs.kicad_pcb) | Five preliminary Ø1.68 mm spring bases on F.Cu with 2.54 mm pitch wire breakouts. Confirm a real spring part, footprint, plating, body height, pad adhesion and solder process before fabrication. |
| [Contact table](pcb/contacts.csv) | Coordinates share the assembly datum, viewed from above the display. The rear view mirrors X. A 13.8 mm pitch circle carries eight locations. |
| [Parts and allowances](pcb/parts.csv) | The nine first-unit groups total $65–150. These are planning estimates, not supplier quotes. This excludes the fit test and the separate $10–30 link experiment. |

Both small boards preserve two returns as GND_A and GND_B. Tie them at the respective harness endpoints. Position 2 carries core TX to body RX and 3 returns body TX to core RX. Pull position 5 up on the watch and strap it to ground on the body. Leave positions 6–8 empty. No dock power or charging is provided. Use USB-C. Protect against back-power when either end is off.

A 2.60 mm working height is allocated above the spring PCB. At the upper end of the fork clearance the distance can grow by 0.30 mm before additional print and assembly tolerances. Verify that the shortest spring still makes contact and the longest cannot bottom out. The pin barrels in the model represent a compressed pose. The gauge and tray alone cannot establish electrical reliability.

### Before releasing a main PCB

- Obtain samples and drawings for the [GL178AMC02B panel](https://lcdscreenmfg.com/product/1-78inch-amoled-display-368448-qspi-interface-smartwatch-oled-touchscreen-panel/), touch flex, USB-C plug, microphone, speaker and pouch. Confirm display bias rails, exact pinout, logic levels, glass corners, connector height and flex bend radii. The flex and leads in STEP are placeholders. Passive parts are representative. The current envelope does not prove cable assembly or service access.
- Confirm the [ESP32-S3-WROOM-1U module dimensions](https://www.espressif.com/sites/default/files/documentation/esp32-s3-wroom-1_wroom-1u_datasheet_en.pdf) including the mated RF connector. Fit the antenna away from display metal, battery foil, ground and the wrist. Use a polymer frame for initial tests. The metal finish is a visual treatment. Test the antenna in the final enclosure. Follow [Espressif’s layout guide](https://docs.espressif.com/projects/esp-hardware-design-guidelines/en/latest/esp32s3/pcb-layout-design.html).
- Review [BQ24074](https://www.ti.com/product/BQ24074), [TPS63021](https://www.ti.com/product/TPS63021) and [MAX98357A](https://www.analog.com/en/products/max98357a.html) reference circuits. Select a protected pack with thermistor and documented charge limits. Verify the charger, stop conditions, USB current limits, transient load and temperature on the bench. Do not apply pressure to a pouch. Resolve swelling allowance, acoustic ducts, sealing and insulation before fitting a battery or doing any wear test.
- Convert the logical sheet to part-numbered circuits with actual pin numbers, verified footprints, bias networks, level matching, decoupling, ESD, power-off isolation, test points and boot straps. Review UART0 boot messages. Validate differential impedance against the manufacturer's stack. Check USB, power integrity, RF and the touch/display sequence on a breakout before miniaturizing.
- Port the firmware for 368 × 448, CST820B, I²S microphone, MAX98357A and the seat input. The stock 410 × 502 Waveshare image uses different peripherals. Keep the MX1 read-only protocol. Do not flash the stock image to this design.

## Buy and customize after the fit test

The [$29.99–31.99 Waveshare 2.06](https://www.waveshare.com/product/esp32-s3-touch-amoled-2.06.htm) is the closest low-cost donor for the current firmware. Retain its board, factory case and existing power circuit, flash over USB and use a separately dimensioned carrier. The [existing tray and wiring guide](../README.md) apply to that unit only. Its internal UART pads need an adapter. The stock case cannot snap into the smaller C1 socket.

For editable open hardware, [SQFMI Watchy](https://watchy.sqfmi.com/docs/hardware/) publishes [KiCad sources](https://github.com/sqfmi/watchy-hardware) and has a [kit listing](https://shop.sqfmi.com/products/watchy-kit). Check current availability and hardware revision. Its e-paper and button interface would require a display, touch and audio redesign for this brief.

## Rebuild and checks

From the MECH2X root, use Python 3.12 with CadQuery 2.8, ReportLab 5.2 and pypdf 7.4, the Liberation fonts, and KiCad 10 with its own system Python bindings. The original workspace has these in the local CAD environment and system KiCad installation.

```sh
D=watch/hardware/custom
.tools/cad/bin/python "$D/src/model.py"
python3 "$D/src/boards.py"
python3 "$D/src/schematic.py"
node "$D/src/film.mjs"
cp .tools/poses/*.png "$D/docs/views/"
.tools/cad/bin/python "$D/src/drawings.py"
node "$D/src/export.mjs"
npm run build
npm run test:hardware
```

The model generator exports STEP, DXF, STL, [fit checks](cad/fit-check.json) and the browser mesh. The CAD check tests nominal solid intersections and a reversed gauge. It does not include manufacturing tolerances, fasteners, force or motion simulation. The KiCad logical ERC uses abstract passive symbols. Default DRC of the two small boards checks copper geometry only. No Gerbers or production BOM have been released.
