# MX1 body interface

A body identifies itself. The watch chooses a stored sequence of read requests and issues them once per second. All five profiles are read-only bench examples. A car profile measures distance, speed and charge. Navigation, walking, grasping, rescue decisions and switching electrical loads are outside this firmware.

## First wired test

The watch has two independent connections. Its normal USB-C port carries the desktop protocol and firmware flashing. The body uses [UART0 debug pads on the Waveshare 2.06 board](https://docs.waveshare.com/ESP32-S3-Touch-AMOLED-2.06#pinout-definition). These pads are internal. Installing a breakout requires opening the case and fine soldering. Start with simulated bodies. Only proceed after confirming the board revision against the [schematic](https://files.waveshare.com/wiki/ESP32-S3-Touch-AMOLED-2.06/ESP32-S3-Touch-AMOLED-2.06.pdf).

| Watch signal | Body or 3.3 V logic UART adapter |
|---|---|
| U0TXD, GPIO43 | RX |
| U0RXD, GPIO44 | TX |
| GND | GND |

Use 3.3 V logic with power off during wiring. Keep VCC, motor power and battery leads separate. Do not connect RS-232 or 5 V logic. Confirm signal levels and common ground before attaching. The watch supplies no body power. This prototype does not implement electrical hot-plug protection. Test a link drop by stopping the emulator.

With the watch USB bridge running and a separate USB-UART adapter connected to the reserved pads, run this from the project root. Replace the path with the adapter port.

```sh
node modules/body.mjs arm /dev/ttyUSB0
```

The emulator sends synthetic samples. In the physical watch's Dock view, wait for **Body arm**, press **Default**, then **Run**. Stop the emulator and check that **Body none** and **STOPPED** appear. Run it with `dog` and check that the arm program cannot run. A restart always requires an explicit Run. For a real sensor board, implement the small body protocol below. [body.mjs](body.mjs) demonstrates framing and the sensor callback.

## Protocol

Use 115200 baud, 8N1, printable ASCII, LF line endings. CR before LF is accepted. One body per UART. Ignore unrelated boot messages. The body receiver accepts lines up to 96 characters.

| Direction | Example | Meaning |
|---|---|---|
| Body to watch | `MX1 ID arm` | Announce every 500 ms |
| Watch to body | `MX1 READ arm torque` | Request one allowlisted sensor |
| Body to watch | `MX1 VALUE arm torque 0.12 Nm` | Return a short reading |
| Watch to body | `MX1 STOP` | Cancel the current read sequence |

Receiving another ID or losing the heartbeat for 1.6 seconds clears the running state. The ID denotes compatibility only. It does not authenticate a body. Treat this as a trusted wired bench link. The watch issues no actuator writes. A later motion controller would need independent physical power isolation, emergency stop, safety limits, local watchdogs and a separate validated command protocol. Keep autonomous motion and high-energy equipment out of this bench test.

## Program format

Export a file from Modules, modify it, and import it on desktop or phone. A small valid example follows.

```json
{"id":"arm","program":"Thermal watch","version":"1.1.0","steps":["temp","joints","temp","torque"]}
```

Each step names a sensor in the target's [catalog](profiles.json). One to eight steps repeat in order. No scripts, arbitrary native binaries, shell strings or user-specified file paths are executed. Imports replace the matching library program and require redeployment. The ESP32 holds five built-in defaults and the last uploaded sequence in nonvolatile storage. Extend the catalog, firmware table and body adapter together when adding a new machine.

## Desktop USB protocol

The watch emits `ORBIT1 body=arm loaded=arm loop=idle reads=0` every second. The bridge sends local wall time and exposes status in the USB panel. Examples of commands:

```text
TEST
LOAD arm temp,joints,temp,torque
RUN
STOP
NOTE Verify the left joint.
PROMPT Explain the project layout.
```

An `ACK` line reports outcomes. Read **loaded** and **body** before running. A disconnected watch may keep running its local sensor program while a body is still present. The watch can request `ASK codex`, `ASK claude` and `CANCEL` on its separate USB link. The bridge accepts only the prompt pinned during this bridge session. Program uploads are distinct from firmware flashing. Firmware updates require the local USB bootloader and the [build procedure](../watch/hardware/README.md).
