# Orbit One launch films

[Watch the film on GitHub Pages](https://abdullibrahim733-pixel.github.io/mech2x/#film) · [Download the edit kit](Orbit-One-edit-kit.zip)

The 48-second film follows a developer building a robotic arm and a rover. Both need a way to read sensors. The film shows how a removable W1 watch could serve both machines. The 20.5-second vertical cut opens on the watch and takes the viewer straight to the transfer.

Both edits end at the [MECH2X browser simulator](https://abdullibrahim733-pixel.github.io/mech2x/). The watch and docking sequence are concept renders of the W1 developer prototype. Joint angles and range values are simulated. The dock carries data only. The watch is shown powered down during transfer.

## Deliverables

| Film | Frame | Duration | Captions |
| --- | --- | --- | --- |
| Orbit-One.mp4 | 1920 × 1080 | 48 seconds | Orbit-One.en.srt |
| Orbit-One-vertical.mp4 | 1080 × 1920 | 20.5 seconds | Orbit-One-vertical.en.srt |

Each MP4 contains H.264 video at 24 fps, stereo AAC at 48 kHz and a selectable English subtitle track. The website uses the matching WebVTT captions. The SRT is for services that accept a separate caption upload. Select the matching poster JPEG for a thumbnail.

## Rebuild

Run from the project root or from the unzipped edit kit. The kit includes the model files, captured interface states, QR image, finished audio mixes, caption tracks and renderer. The final films and intermediate frames are separate. The build uses Node 22.14 or later, Google Chrome, Bash, FFmpeg with libx264 and a WebGL 2 context. Install Adwaita Mono to match the technical labels. The display and text fonts come from npm.

```sh
npm ci
node watch/launch/src/render.mjs
bash watch/launch/src/finish.sh
FILM_FORMAT=vertical node watch/launch/src/render.mjs
FILM_FORMAT=vertical bash watch/launch/src/finish.sh
```

The default render uses Chrome with software rendering available. On a Linux NVIDIA PRIME system with X11, set `export FILM_GPU=nvidia` before rendering to match the production setup. Run `bash watch/launch/src/check.sh` with FFprobe and ZBar installed to decode both movies, compare captions, count frames and read the QR codes at two resolutions.

## Edit

- Change the typography, copy, pacing, camera paths and overlay graphics in `watch/launch/src/film.js`. The functions `renderFrame` and `portrait` set the two timelines.
- Adjust the lighting, pivots and docking positions in `watch/launch/src/studio.js`. The 3D model comes from `watch/hardware/waveshare/cad/Orbit-W1.glb`. The editable Blender file is beside it.
- To update only a section, run `node watch/launch/src/render.mjs 38 42.59` and repeat the finishing step. The numbers are seconds, with the end excluded. For stills, run `node watch/launch/src/render.mjs proof 1.5 14 19.5 35 41 45`. Look in `.tools/launch/proof`. Add `FILM_FORMAT=vertical` for the other edit and look under `.tools/launch/vertical`.
- Replace the appropriate 48 kHz WAV mix and its SRT together when changing the script. Run the finishing step to remux without rerendering pictures.
- To refresh the browser sequence from the public simulator, run `node watch/launch/src/platform.mjs`. To regenerate the two robot assets, use `blender -b -t 4 -P watch/launch/src/machines.py`. Both steps are optional and overwrite their respective inputs.
- If the website moves, update the QR image in `watch/launch/assets/link.png`, both on-screen addresses in `film.js`, the capture URL in `platform.mjs` and the expected address in `check.sh`. Render and test both films again.
