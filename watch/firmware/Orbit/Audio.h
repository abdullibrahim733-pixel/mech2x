#pragma once
#include <ESP_I2S.h>
#include <es8311.h>
#include <Wire.h>

// Waveshare 2.06, ES7210 microphone pair and ES8311 playback.
// 16 kHz, MCLK = 256 x fs, 16-bit stereo, I2S slave codecs.
class Memo {
  I2SClass i2s;
  uint8_t *buf = nullptr;
  static constexpr size_t bytes = 16000 * 4 * 3;
  size_t used = 0, cursor = 0;
  bool attempted = false, ready = false;
  bool begin() {
    if (attempted)
      return ready;
    attempted = true;
    pinMode(46, OUTPUT);
    digitalWrite(46, LOW);
    buf = (uint8_t *)ps_malloc(bytes);
    if (!buf)
      return false;
    i2s.setPins(41, 45, 40, 42, 16);
    if (!i2s.begin(I2S_MODE_STD, 16000, I2S_DATA_BIT_WIDTH_16BIT, I2S_SLOT_MODE_STEREO,
                   I2S_STD_SLOT_BOTH))
      return false;
    auto dac = es8311_create(0, ES8311_ADDRRES_0);
    es8311_clock_config_t clock = {false, false, true, 4096000, 16000};
    if (!dac || es8311_init(dac, &clock, ES8311_RESOLUTION_16, ES8311_RESOLUTION_16) != ESP_OK ||
        es8311_sample_frequency_config(dac, 4096000, 16000) != ESP_OK ||
        es8311_voice_volume_set(dac, 35, nullptr) != ESP_OK)
      return false;
    // ES7210 MIC1 and MIC2 only. Register settings follow Espressif esp_codec_dev.
    const uint8_t init[][2] = {{0, 0xff},    {0, 0x41},    {1, 0x3f},    {9, 0x30},    {10, 0x30},
                               {0x23, 0x2a}, {0x22, 10},   {0x40, 0x43}, {0x41, 0x70}, {7, 0x20},
                               {2, 0xc1},    {4, 1},       {5, 0},       {0x11, 0x60}, {0x12, 0},
                               {1, 0x34},    {6, 0},       {0x47, 8},    {0x48, 8},    {0x4b, 0},
                               {0x4c, 0xff}, {0x43, 0x16}, {0x44, 0x16}, {0, 0x71},    {0, 0x41}};
    for (auto &pair : init) {
      Wire.beginTransmission(0x40);
      Wire.write(pair, 2);
      if (Wire.endTransmission())
        return false;
    }
    return ready = true;
  }

public:
  enum Mode { Idle, Recording, Playing, Fault } mode = Idle;
  bool hasClip() const { return used > 0; }
  void record() {
    if (!begin()) {
      mode = Fault;
      return;
    }
    used = 0;
    mode = Recording;
  }
  void play() {
    if (used) {
      cursor = 0;
      digitalWrite(46, HIGH);
      mode = Playing;
    }
  }
  void stop() {
    if (ready)
      digitalWrite(46, LOW);
    if (mode != Fault)
      mode = Idle;
  }
  void tick() {
    if (mode == Recording) {
      size_t n = i2s.readBytes((char *)buf + used, min(size_t(1024), bytes - used));
      used += n;
      if (!n || used >= bytes)
        stop();
    } else if (mode == Playing) {
      size_t n = i2s.write(buf + cursor, min(size_t(1024), used - cursor));
      cursor += n;
      if (!n || cursor >= used)
        stop();
    }
  }
};
