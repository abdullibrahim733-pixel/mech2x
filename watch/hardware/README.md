# Orbit One development watch

The [W1 Waveshare retrofit](waveshare/README.md) adds the signature wrap, two receivers, universal KiCad contact board and a transfer animation. The prices below cover the simpler gravity tray only.

For the custom design, start with [C1](custom/README.md). This page covers the off-the-shelf alternative only. Its case, tray and PCB are different.

**Rev A is a bench prototype.** Start with the stock watch. Use USB-C for desktop control, and keep a separate microcontroller or Linux board in each robot. The watch selects a profile and runs a repeating sensor program. The body handles its own peripherals, power, timing and safety. The phone is an optional remote for the same desktop bridge.

## Build budget

| Part | USD allowance | Why |
|---|---:|---|
| [Waveshare ESP32-S3-Touch-AMOLED-2.06](https://www.waveshare.com/esp32-s3-touch-amoled-2.06.htm) | $29.99–31.99 | Select the battery option for wrist use. Includes case and removable straps. |
| USB-C data cable | $0–4 | Reuse a known data cable. |
| [Printed tray](orbit-tray.stl) and mounting hardware | $1–4 | Assumes access to a printer. |
| Optional 3.3 V logic USB-to-UART adapter and wire | $3–7 | Simulates a robot body from a second USB port. |

**Target $34–47 for the full bench** before taxes, freight and tools. Only the board line uses the manufacturer's listing. The others are estimates. No new cloud service, phone app subscription or external display is needed. The robot bodies, any paid CLI usage and your existing desktop or VPS are outside this allowance.

The [board manual](https://docs.waveshare.com/ESP32-S3-Touch-AMOLED-2.06) specifies 32 MB flash, 8 MB PSRAM, 410 × 502 touch AMOLED, dual microphone capture, onboard speaker, USB, RTC and a TF slot. The [dimension drawing](https://files.waveshare.com/wiki/ESP32-S3-Touch-AMOLED-2.06/Esp32-s3-touch-amoled-2_06_dimensions.pdf) shows a 42 × 50.8 × 13.6 mm case. It is a large watch. Print a paper outline at actual size to judge wrist fit. Battery life, thermal behavior, acoustic quality and water resistance are unverified. Keep development on the bench until those checks are complete.

## Fit the tray

1. Print [orbit-tray.stl](orbit-tray.stl) flat, opening up, in millimetres. The 49 × 69 × 10 mm model is one closed solid. Suggested first print is PETG, 0.2 mm layers, three walls. Use the 3 mm base as the print bed face.
2. Check the 43.1 × 51.9 mm pocket with a dummy first. The rails allow 0.55 mm per side around the nominal case. Check the USB plug, keys and speaker clearance with the straps off. Avoid pressure on the display or battery. The 26 × 34.8 mm window opens the back.
3. Four 3.5 mm clearance holes use a 32 × 61 mm pattern. Mount to a stationary test plate. This gravity tray has no latch. Keep it horizontal. Add and validate independent positive retention before any moving-body use.
4. To change tolerances, edit [cradle.py](cradle.py) and run `uv run watch/hardware/cradle.py` from the project root. The script verifies the solid before export. A physical fit test is still required.

## First bench session

1. Verify the exact board model. Check the [assembly and flashing instructions](https://docs.waveshare.com/ESP32-S3-Touch-AMOLED-2.06/Arduino) and save the factory firmware or locate the manufacturer recovery image before changing it. Use the stock power circuit. Leave all motors, actuators, mains and machine power outputs disconnected.
2. From the project root run the commands below on x86-64 Linux. The initial toolchain download takes about 1.7 GB and the local toolchain uses several GB on disk. The preparation script is only needed on a fresh checkout. The build downloads three pinned [Waveshare ES8311 driver files](https://github.com/waveshareteam/ESP32-S3-Touch-AMOLED-2.06/tree/b69801e9f059a4ee1a7b7871e56bd6b99ebfe4fe/examples/arduino/examples/08_ES8311) into the ignored tool cache.
   
   ```sh
   watch/firmware/prepare.sh
   watch/firmware/build.sh
   .tools/arduino-cli board list --config-file .tools/arduino-cli.yaml
   ```
3. The build alone never flashes a board. After identifying the correct port and closing any serial client, replace the example path below. Upload replaces the existing firmware. If needed, hold BOOT while connecting USB per the vendor guide.
   
   ```sh
   watch/firmware/build.sh --upload --port /dev/ttyACM0
   ORBIT_USB=/dev/ttyACM0 npm start
   ```
4. Click **Simulator → USB watch** via the simulator badge or Settings. Confirm an ORBIT1 heartbeat, press **TEST**, and check display, touch ACK and PSRAM. USB sets the board clock to desktop wall time. Unplug and check that the RTC retains the time. Time zone and daylight saving changes require a new sync.
5. Pin a short library note. Open **Apps → File** on the hardware and check paging. The bridge sends a 768-character ASCII preview. Markdown is rendered in the console and shown as source on hardware. For agent control, pin a single-line prompt, enable CLI access and use **Apps → Agents**. This starts a real desktop job. **Reply** shows a limited excerpt. Re-pin after restarting the bridge.
6. Tap **Apps → Voice → Record** for three seconds of volatile stereo audio. Test playback at a distance from your ear. This exercises the ES7210 and ES8311. Microphone gain and signal routing need a real board check. No cloud transcription is used.
7. For the body link follow [the dock protocol](../../modules/README.md). Use **Modules → Send** for physical USB deployment, then the USB panel's **RUN** and **STOP**. The Overview attach and deploy controls always operate the simulator.

## Design direction

The original [Blender study](render.py) uses a brushed metal rim, ivory ribs, dark glass and one orange action key. The signature is repeated on each body with circular joint covers and orange insets. The crown and eight rear contacts are visual proposals. The stock case has buttons and exposed internal pads. This revision has no pogo pin PCB or charging contacts.

Regenerate the concept art with Blender 5 from the repository root.

```sh
blender -b -t 4 -P watch/hardware/render.py -- watch band back arm dog rover scout meter
```

For a later mechanical revision, first prove the passive tray and low-voltage serial protocol. Then measure the actual assembly, design a keyed carrier and a protected, replaceable interposer, and validate contact order and retention on a dummy body. Leave charging on USB. The prototype does not make safety-rated decisions or drive actuators.
