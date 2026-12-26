#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/../.."
# Waveshare's Apache-2.0 ES8311 I2C driver. Keep it in the build cache.
codec=.tools/sketches/libraries/OrbitES8311
mkdir -p "$codec"
ref=b69801e9f059a4ee1a7b7871e56bd6b99ebfe4fe
for file in es8311.c es8311.h es8311_reg.h; do
 if [[ ! -s "$codec/$file" ]]; then
   curl -fsSL --retry 3 "https://raw.githubusercontent.com/waveshareteam/ESP32-S3-Touch-AMOLED-2.06/$ref/examples/arduino/examples/08_ES8311/$file" -o "$codec/$file.tmp"
   mv "$codec/$file.tmp" "$codec/$file"
 fi
done
if [[ "${1:-}" == --drivers-only ]]; then exit; fi
board='esp32:esp32:esp32s3:CDCOnBoot=cdc,USBMode=hwcdc,FlashSize=32M,PSRAM=opi,PartitionScheme=app13M_data7M_32MB'
.tools/arduino-cli compile --config-file .tools/arduino-cli.yaml -j 3 --fqbn "$board" --output-dir .tools/firmware watch/firmware/Orbit "$@"
