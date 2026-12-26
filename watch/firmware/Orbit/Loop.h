#pragma once
#include <stdint.h>
#include <string.h>

// A program is a bounded sequence of sensor reads. The same parser runs on
// the ESP32 and in host tests. Never accept executable code over the dock.
struct Profile {
  const char *id, *sensors;
};
constexpr Profile profiles[] = {{"arm", "joints,torque,temp"},
                                {"rover", "range,speed,battery"},
                                {"dog", "tilt,feet,battery"},
                                {"scout", "range,light,temp"},
                                {"meter", "voltage,current,watts"}};
inline const Profile *identity(const char *id) {
  for (auto &p : profiles)
    if (!strcmp(id, p.id))
      return &p;
  return nullptr;
}

struct Program {
  const Profile *body = nullptr;
  char steps[8][12] = {};
  uint8_t count = 0;
  bool parse(const Profile *target, const char *csv) {
    if (!target || !csv || !*csv)
      return false;
    Program next;
    next.body = target;
    while (true) {
      size_t len = strcspn(csv, ",");
      if (len == 0 || len >= sizeof steps[0] || next.count == 8)
        return false;
      bool allowed = false;
      for (auto p = target->sensors; *p;) {
        size_t n = strcspn(p, ",");
        if (n == len && !strncmp(csv, p, n))
          allowed = true;
        p += n;
        if (*p)
          ++p;
      }
      if (!allowed)
        return false;
      memcpy(next.steps[next.count++], csv, len);
      if (!csv[len])
        break;
      csv += len + 1;
    }
    *this = next;
    return true;
  }
};

struct Dock {
  Program program;
  const Profile *body = nullptr;
  uint32_t seen = 0, lastPoll = 0, reads = 0;
  bool running = false;
  void stop() { running = false; }
  void hello(const char *id, uint32_t now) {
    const Profile *incoming = identity(id);
    if (incoming != body) {
      stop();
      reads = 0;
    }
    body = incoming;
    seen = now;
  }
  void expire(uint32_t now) {
    if (body && now - seen >= 1600)
      hello("", now);
  }
  bool start(uint32_t now) {
    expire(now);
    if (!body || body != program.body || !program.count || running)
      return false;
    running = true;
    lastPoll = now - 1000;
    reads = 0;
    return true;
  }
  const char *poll(uint32_t now) {
    expire(now);
    if (!running || now - lastPoll < 1000)
      return nullptr;
    lastPoll = now;
    return program.steps[reads++ % program.count];
  }
};
