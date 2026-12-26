#!/usr/bin/env bash
# Installs a project-local Arduino toolchain on x86-64 Linux. No changes in ~/Arduino.
set -euo pipefail
cd "$(dirname "$0")/../.."
mkdir -p .tools
cd .tools
if [[ ! -x arduino-cli ]]; then
  curl -fsSL --retry 3 https://downloads.arduino.cc/arduino-cli/arduino-cli_latest_Linux_64bit.tar.gz | tar xzf - arduino-cli
fi
cat > arduino-cli.yaml <<CFG
directories:
  data: $PWD/data
  downloads: $PWD/staging
  user: $PWD/sketches
board_manager:
  additional_urls:
    - https://espressif.github.io/arduino-esp32/package_esp32_index.json
network:
  connection_timeout: 300s
CFG
if [[ ! -d data/packages/esp32/hardware/esp32/3.3.11 ]]; then
  ./arduino-cli core update-index --config-file arduino-cli.yaml
  ./arduino-cli core install esp32:esp32@3.3.11 --config-file arduino-cli.yaml
fi
./arduino-cli lib install 'GFX Library for Arduino@1.7.0' --config-file arduino-cli.yaml
