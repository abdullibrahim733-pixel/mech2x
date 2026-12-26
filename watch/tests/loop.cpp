#include "../firmware/Orbit/Loop.h"
#include <cassert>
#include <cstdio>
int main() {
  Dock d;
  assert(!d.start(0));
  for (const auto &p : profiles) {
    printf("%s %s\n", p.id, p.sensors);
    assert(d.program.parse(identity(p.id), p.sensors));
    d.hello(p.id, 10);
    assert(d.start(10));
    for (int i = 0; i < 8; i++) {
      d.hello(p.id, 10 + i * 1000);
      auto step = d.poll(10 + i * 1000);
      assert(step && !strcmp(step, d.program.steps[i % 3]));
      assert(!d.poll(11 + i * 1000));
    }
    assert(!d.poll(8610));
    assert(!d.running && !d.body);
  }
  auto arm = identity("arm");
  assert(!d.program.parse(arm, ""));
  assert(!d.program.parse(arm, "speed"));
  assert(!d.program.parse(arm, "joints,"));
  assert(!d.program.parse(arm, "joints,,torque"));
  assert(!d.program.parse(arm, "joints,temp,temp,temp,temp,temp,temp,temp,temp"));
  assert(!d.program.parse(arm, "joints,exec"));
  assert(d.program.body == identity("meter"));
  d.hello("arm", 1);
  assert(!d.start(1));
  assert(d.program.parse(arm, "temp"));
  assert(d.start(1));
  d.hello("dog", 10);
  assert(!d.running);
  d.hello("arm", 0xffffff00);
  assert(d.start(0xffffff00));
  assert(d.poll(0xffffff00));
  d.hello("arm", 300);
  assert(d.poll(744));
  d.hello("unknown", 900);
  assert(!d.running && !d.body);
}
