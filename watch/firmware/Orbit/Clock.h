#pragma once
#include <Wire.h>
#include <sys/time.h>

// PCF85063A, local wall clock. The USB bridge already applies its zone offset.
namespace WallClock {
constexpr uint8_t address = 0x51;
inline int decimal(uint8_t b) { return 10 * (b >> 4) + (b & 15); }
inline uint8_t bcd(int d) { return ((d / 10) << 4) | (d % 10); }
inline void apply(time_t t) {
  timeval v = {t, 0};
  settimeofday(&v, nullptr);
}
inline void restore() {
  Wire.beginTransmission(address);
  Wire.write(4);
  if (Wire.endTransmission(false) || Wire.requestFrom(address, 7) != 7)
    return;
  uint8_t data[7];
  for (auto &v : data)
    v = Wire.read();
  if (data[0] & 0x80)
    return; // oscillator stop flag
  tm dt = {};
  dt.tm_sec = decimal(data[0]);
  dt.tm_min = decimal(data[1]);
  dt.tm_hour = decimal(data[2]);
  dt.tm_mday = decimal(data[3]);
  dt.tm_mon = decimal(data[5]) - 1;
  dt.tm_year = decimal(data[6]) + 100;
  if (dt.tm_year < 124 || dt.tm_mon < 0 || dt.tm_mon > 11 || dt.tm_mday < 1 || dt.tm_mday > 31 ||
      dt.tm_hour > 23 || dt.tm_min > 59 || dt.tm_sec > 59)
    return;
  apply(mktime(&dt));
}
inline void sync(time_t t) {
  if (t < 1704067200 || t >= 4102444800LL)
    return;
  apply(t);
  tm dt;
  gmtime_r(&t, &dt);
  Wire.beginTransmission(address);
  Wire.write(4);
  uint8_t data[] = {bcd(dt.tm_sec),  bcd(dt.tm_min),     bcd(dt.tm_hour),      bcd(dt.tm_mday),
                    bcd(dt.tm_wday), bcd(dt.tm_mon + 1), bcd(dt.tm_year - 100)};
  Wire.write(data, 7);
  Wire.endTransmission();
}
} // namespace WallClock
