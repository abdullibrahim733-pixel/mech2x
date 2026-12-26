# MECH2X

**01 · Orbit One** is a low-cost watch and detachable controller prototype. The watch runs the clock, interface and sensor sequence. Your desktop or VPS handles the models. Each body keeps its own sensors, power, motor control and safety logic.

[Watch the launch film](https://abdullibrahim733-pixel.github.io/mech2x/#film) · [Launch the simulator](https://abdullibrahim733-pixel.github.io/mech2x/) · [Explore the C1 hardware](https://abdullibrahim733-pixel.github.io/mech2x/#hardware) · [Try the W1 transfer](https://abdullibrahim733-pixel.github.io/mech2x/waveshare.html)

The GitHub Pages demo runs in your browser. Test the module loop, timer and library without a server. Notes and program edits are kept in the current tab until you close it. Download your work to keep a copy. USB, remote jobs and paired devices require the local bridge.

Select **Watch film** on the overview to play the 48-second cinematic cut on desktop or the 20.5-second vertical cut on mobile. The [film project](watch/launch/README.md) includes both edits, captions and the 3D scenes.

![Orbit One simulator](watch/preview.png)

## Waveshare retrofit

Open the [W1 transfer viewer](https://abdullibrahim733-pixel.github.io/mech2x/waveshare.html) or the [offline version](watch/hardware/waveshare/Orbit-W1.html). The [build notes and costs](watch/hardware/waveshare/README.md) cover the 2.06-inch donor, pearl wrap, detachable sled and one shared contact PCB. Print the fit samples and check a real donor before ordering.

## Custom hardware

Open the [interactive exploded view](https://abdullibrahim733-pixel.github.io/mech2x/#hardware) and select **Transfer** to see the watch move to a robot. The [C1 hardware study](watch/hardware/custom/README.md) includes the offline viewer, 22-second video, STEP assembly, fit-test prints, dimensioned drawings and KiCad work. C1 is a separate 1.78-inch custom design. The existing firmware targets the 2.06-inch Waveshare development watch.

## Try the watch

Open [Orbit One](http://127.0.0.1:4173). The original workspace already has the dependencies and production build. Use `npm start` to restart it. For a clean checkout, use Node.js 22.14 or later and run all three commands from this folder.

```sh
npm ci
npm run build
npm start
```

- **Wrist, Core and Back** show the three concept views. Click the crown or grid to open apps. Tap the time for a countdown. The timer dialog can also calculate intervals across midnight.
- **Module dock → Attach → Deploy → Run** starts a simulated arm. Check the sensor at the wrist. Stop or detach, then try another body in **Modules**. Export a program and change its sensor sequence to build your own diagnostic.
- **Library** stores text, prompts and Markdown. Import a file, preview, edit, read aloud or send a saved prompt to an agent. The browser microphone records locally. Download the clip before closing. The [microphone API](https://developer.mozilla.org/en-US/docs/Web/API/MediaDevices/getUserMedia) needs localhost or HTTPS.
- **Activity** shows recent events and the latest job. **Settings** changes the strap finish and clock format and opens the physical USB controls.

## What works

| Area | Implemented | Verification |
|---|---|---|
| Console | Touch simulator, shared files, program editor via JSON import, timer, voice recorder and read-aloud | Desktop and phone-sized Chrome tests with a simulated microphone |
| Watch | Touch UI, RTC, dimming, timer, pinned file or prompt, short RAM memo, USB commands, UART sensor loops | Compiled for Waveshare 2.06. Needs real display, audio, power and cable tests |
| Host jobs | Start, monitor and cancel bridge-owned Codex or Claude Code jobs. VPS probe and one-way library backup | Tested with local stand-ins. No live accounts or VPS used |
| Dock | Five body profiles, heartbeat timeout, UART emulator and printable tray | Native parser tests, pseudo-terminal test and solid mesh checks. No physical fit or motion tests |

**The simulator and USB watch have separate controls.** The simulated battery and Wi-Fi icons are artwork. This firmware uses USB for the desktop and UART for robot bodies. Direct phone-to-watch Bluetooth, untethered watch sync, arbitrary executable packages, a locking contact dock and autonomous motion remain future work.

### Hardware

See the [parts budget and USB build guide](watch/hardware/README.md), [printable tray](watch/hardware/orbit-tray.stl), [firmware](watch/firmware/Orbit/Orbit.ino) and [body interface](modules/README.md). The provisional target is **$34–47** including the adapter, assuming local printing and existing tools. The removable stock strap lets you start without a custom enclosure.

## Optional connections

The bridge binds to loopback. Stop it before restarting with new options. The library lives in `.mech2x/library.json` as plain text. Keep secrets out of notes. Jobs, recent events, timer and simulator state reside in memory. Set `ORBIT_DATA` to change the storage directory or `PORT` to change the port. Every authorized client shares the same controls.

### Desktop and VPS

By default you can save prompts. To run real jobs, use authenticated CLIs on a trusted host. Set the working folder to the project you want the agent to see.

```sh
ORBIT_AGENTS=1 ORBIT_WORKSPACE="$PWD" npm start
```

The bridge runs one job at a time. [Codex](https://developers.openai.com/codex/noninteractive/) uses an ephemeral read-only session. [Claude Code](https://code.claude.com/docs/en/cli-reference) uses print mode with tools disabled. These start new jobs. They cannot take over existing terminal sessions. Model use can incur charges. Stopping a job targets its local process group. With SSH, a disconnect does not guarantee a remote process has exited.

Add `ORBIT_VPS=my-box` to the startup command for SSH. Use an existing SSH config alias with a verified host key, key-based login and noninteractive PATH. Click **VPS → Check connection**. The VPS target runs commands in the remote login directory. **Sync library to VPS** replaces the remote file `~/.mech2x/library.json` after confirmation. It is a one-way snapshot. There is no automatic merging.

### Phone

Use an HTTPS reverse proxy reachable only on your private network or VPN. Forward to `127.0.0.1:4173`, preserving Host, Origin, Authorization and the custom X-Orbit headers. Generate a random token and substitute your actual HTTPS origin without a trailing slash.

```sh
export ORBIT_TOKEN="$(openssl rand -hex 32)"
export ORBIT_ORIGIN="https://orbit.example.com"
npm start
```

Enter the token in the desktop and phone browsers via a private transfer. It stays in each tab’s session storage. Restart with a new token to revoke access. Do not forward an unprotected bridge to the internet. The Phone indicator reflects recent touch-browser activity. The phone can operate the simulator, update the library and send programs to a USB-connected watch through the desktop.

## GitHub Pages

The source project lives on `main`. GitHub Pages serves the root of `gh-pages` using the compiled browser demo. Publishing only includes the Vite output, its public assets and a `.nojekyll` file. A push to `main` alone leaves the live site unchanged.

- `npm run build:pages` builds the standalone site in `watch/console/dist-pages`.
- `npm run test:pages` tests both film formats, the simulator and both viewers under a project subdirectory using Chrome.
- From a checkout with write access, `npm run deploy:pages` rebuilds and publishes to `origin/gh-pages`. Review and commit source changes first.
- `npm run test:pages -- https://abdullibrahim733-pixel.github.io/mech2x/` checks the deployed site.

## Development

- `npm run dev` starts Vite with the default running bridge on port 4173. Use `npm run build` to refresh production assets.
- `npm test` covers C++17 firmware logic, simulated loops, request boundaries, mock jobs, VPS backup and serial communication. The pseudo-terminal test uses `socat` when installed.
- `npm run test:ui` runs two isolated browser clients against a temporary library. Requires Chrome and a current production build. Set `CHROME_CHANNEL=chromium` to use Playwright’s Chromium.
- `watch/firmware/build.sh` produces firmware in `.tools/firmware/`. The project-local Arduino toolchain is ignored. Run `watch/firmware/prepare.sh` to recreate it on x86-64 Linux.

Keep later gadgets in their own directories beside [watch](watch/). Reuse the [module catalog](modules/profiles.json) and the watch’s soft metal edges, matte light surfaces, dark touch glass and single orange action accent.
