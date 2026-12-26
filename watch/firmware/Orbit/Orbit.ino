// Orbit One / Waveshare ESP32-S3-Touch-AMOLED-2.06, native USB CDC.
#include <Arduino.h>
#include <Arduino_GFX_Library.h>
#include <Preferences.h>
#include <Wire.h>
#include <sys/time.h>
#include "Loop.h"
#include "Audio.h"
#include "Clock.h"

Arduino_ESP32QSPI bus(12, 11, 4, 5, 6, 7);
Arduino_CO5300 lcd(&bus, 8, 0, 410, 502, 22, 0, 0, 0);
Preferences nv;
Dock dock;
Memo memo;
enum Page { Home, Apps, Machine, Note, Agents, Audio, Timer, Output };
Page screen = Home;
constexpr uint16_t ink = 0x0000, white = 0xffff, grey = 0x9cf3, coal = 0x18e4, flame = 0xfb24;
String note, result, sample, notice;
bool prompt = false, dirty = true, displayOk = false, storage = false;
uint32_t deadline = 0, frame = 0, beat = 0;
size_t offset = 0;
const char *bodyId() { return dock.body ? dock.body->id : "none"; }
const char *loaded() { return dock.program.body ? dock.program.body->id : "none"; }
void ack(String s) {
  Serial.println("ACK " + s);
  notice = s;
  dirty = true;
}
void show(Page p) {
  memo.stop();
  offset = 0;
  screen = p;
  dirty = true;
}
void stamp(int x, int y, String s, uint8_t size = 3, uint16_t color = white) {
  lcd.setTextColor(color, ink);
  lcd.setTextSize(size);
  lcd.setCursor(x, y);
  lcd.print(s);
}
void center(int y, const String &s, int size = 3, uint16_t color = white) {
  stamp(max(0, (410 - int(s.length()) * 6 * size) / 2), y, s, size, color);
}
void button(int x, int y, String label, bool accent = false) {
  uint16_t bg = accent ? flame : coal;
  lcd.fillRoundRect(x, y, 172, 74, 28, bg);
  lcd.setTextColor(white, bg);
  lcd.setTextSize(3);
  lcd.setCursor(x + 86 - 9 * label.length(), y + 25);
  lcd.print(label);
}
void pairRow(int y, String a, String b, bool hot = false) {
  button(24, y, a, hot);
  button(214, y, b);
}
uint32_t remaining() {
  if (!deadline)
    return 0;
  int32_t ms = (int32_t)(deadline - millis());
  return ms > 0 ? (ms + 999) / 1000 : 0;
}
void draw() {
  if (!displayOk)
    return;
  if (dirty)
    lcd.fillScreen(ink);
  if (screen == Home) {
    time_t now = time(nullptr);
    struct tm t;
    gmtime_r(&now, &t);
    char buf[32];
    if (dirty || (t.tm_hour == 0 && t.tm_min == 0 && t.tm_sec < 2)) {
      strftime(buf, sizeof(buf), "%a %d %b", &t);
      center(52, now < 1000000000 ? "SYNC VIA USB" : buf, 3, grey);
      for (int k = 0; k < 48; k++) {
        for (int x = 0; x < 410; x += 3) {
          int y = 263 + (int)((35 + k * .34f) * sin(x * .018f + k * .047f) +
                              19 * cos(x * .026f + k * .026f));
          lcd.drawLine(x, y, x + 2, y, k < 14 ? flame : (k % 5 == 0 ? white : grey));
        }
      }
      pairRow(366, "Apps", "Dock", true);
    }
    strftime(buf, sizeof(buf), "%H:%M", &t);
    center(104, now < 1000000000 ? "--:--" : buf, 10);
  } else {
    if (dirty) {
      const char *titles[] = {"",       "Orbit One",  "Module dock", prompt ? "Prompt" : "Note",
                              "Agents", "Voice memo", "Timer",       "Last reply"};
      center(42, titles[screen], 4);
      center(451, "Home", 3, grey);
    }
    if (screen == Apps) {
      pairRow(116, "File", "Agents");
      pairRow(208, "Voice", "Timer");
      pairRow(300, "Dock", "Reply");
    } else if (screen == Machine) {
      center(113, String("Body   ") + bodyId());
      center(159, String("Loaded ") + loaded(), 3, grey);
      center(215, dock.running ? "RUNNING" : "STOPPED", 3, flame);
      center(262, sample.substring(0, 26), 2);
      center(300, notice.substring(0, 27), 2, grey);
      pairRow(344, dock.running ? "Stop" : "Run", "Default", true);
    } else if (screen == Note || screen == Output) {
      const String &s = screen == Note ? note : result;
      if (!s.length())
        center(184, "No data yet", 3, grey);
      for (int i = 0; i < 12; i++)
        stamp(29, 99 + i * 20, s.substring(offset + 29 * i, offset + 29 * (i + 1)), 2);
      pairRow(348, "Prev", "Next");
    } else if (screen == Agents) {
      center(103, prompt ? "Use pinned prompt" : "Pin a prompt via USB", 2, grey);
      pairRow(152, "Codex", "Claude");
      pairRow(245, "Cancel", "Reply");
      center(361, notice.substring(0, 27), 2, flame);
    } else if (screen == Audio) {
      const char *states[] = {"Ready", "Recording", "Playing", "Codec error"};
      center(145, states[memo.mode], 4, flame);
      center(226, "3 seconds / RAM", 3, grey);
      pairRow(328, memo.mode == Memo::Idle ? "Record" : "Stop", "Play", true);
    } else if (screen == Timer) {
      char buf[18];
      uint32_t n = remaining();
      snprintf(buf, sizeof(buf), "%02lu:%02lu", static_cast<unsigned long>(n / 60),
               static_cast<unsigned long>(n % 60));
      center(128, buf, 8);
      if (dirty) {
        pairRow(245, "1 min", "5 min");
        pairRow(335, "25 min", "Reset");
      }
      if (deadline && !n)
        center(207, "Time is up", 3, flame);
    }
  }
  frame = millis();
  dirty = false;
}
void runProgram() {
  if (dock.start(millis()))
    ack("Loop started");
  else
    ack("Check body and program");
}
void stopProgram() {
  dock.stop();
  Serial0.println("MX1 STOP");
  ack("Stopped");
}
void loadProgram(String args) {
  int split = args.indexOf(' ');
  auto p = identity(args.substring(0, split).c_str());
  if (split <= 0 || dock.running || !p || (dock.body && dock.body != p) ||
      !dock.program.parse(p, args.c_str() + split + 1)) {
    ack("Program rejected");
    return;
  }
  sample = "";
  if (storage && nv.putString("program", args))
    ack(String("Stored ") + p->id);
  else
    ack("Loaded in RAM only");
}
uint32_t lastTouch = 0;
bool dimmed = false;
void touch(int x, int y) {
  lastTouch = millis();
  if (dimmed) {
    dimmed = false;
    if (displayOk)
      lcd.setBrightness(120);
    return;
  }
  bool left = x < 205;
  if (screen != Home && y >= 430) {
    show(Home);
    return;
  }
  switch (screen) {
  case Home:
    if (y >= 346)
      show(left ? Apps : Machine);
    else
      show(Timer);
    break;
  case Apps:
    if (y >= 116 && y <= 190)
      show(left ? Note : Agents);
    if (y >= 208 && y <= 282)
      show(left ? Audio : Timer);
    if (y >= 300 && y <= 374)
      show(left ? Machine : Output);
    break;
  case Machine:
    if (y >= 344 && y <= 418) {
      if (left) {
        if (dock.running)
          stopProgram();
        else
          runProgram();
      } else if (dock.body)
        loadProgram(String(bodyId()) + " " + dock.body->sensors);
    }
    break;
  case Note:
  case Output:
    if (y >= 348 && y <= 422) {
      size_t len = (screen == Note ? note : result).length();
      if (left && offset)
        offset -= 348;
      if (!left && offset + 348 < len)
        offset += 348;
      dirty = true;
    }
    break;
  case Agents:
    if (y >= 152 && y <= 226 && prompt) {
      Serial.println(left ? "ASK codex" : "ASK claude");
      notice = "Request sent";
      dirty = true;
    } else if (y >= 245 && y <= 319) {
      if (left) {
        Serial.println("CANCEL");
        notice = "Cancel requested";
        dirty = true;
      } else
        show(Output);
    }
    break;
  case Audio:
    if (y >= 328 && y <= 402) {
      if (memo.mode != Memo::Idle)
        memo.stop();
      else if (left)
        memo.record();
      else
        memo.play();
      dirty = true;
    }
    break;
  case Timer:
    if (y >= 245 && y <= 319)
      deadline = millis() + (left ? 60000 : 300000);
    if (y >= 335 && y <= 409)
      deadline = left ? millis() + 1500000 : 0;
    dirty = true;
    break;
  }
}
void scanTouch() {
  static bool pressed = false;
  Wire.beginTransmission(0x38);
  Wire.write(2);
  if (Wire.endTransmission(false) || Wire.requestFrom(0x38, 5) != 5)
    return;
  bool down = (Wire.read() & 15) == 1;
  int x = (Wire.read() & 15) << 8;
  x |= Wire.read();
  int y = (Wire.read() & 15) << 8;
  y |= Wire.read();
  if (down && !pressed && x < 410 && y < 502)
    touch(x, y);
  pressed = down;
}
void desktopLine(String line) {
  if (line == "RUN")
    runProgram();
  else if (line == "STOP")
    stopProgram();
  else if (line == "TEST") {
    Wire.beginTransmission(0x38);
    ack(String("Display ") + (displayOk ? "OK" : "FAIL") + " / touch " +
        (Wire.endTransmission() ? "FAIL" : "OK") + " / PSRAM " + String(ESP.getPsramSize()));
  } else if (line.startsWith("LOAD "))
    loadProgram(line.substring(5));
  else if (line.startsWith("TIME ")) {
    WallClock::sync(strtoll(line.c_str() + 5, nullptr, 10));
    dirty = true;
  } else if (line.startsWith("NOTE ") || line.startsWith("PROMPT ")) {
    prompt = line.startsWith("PROMPT ");
    note = line.substring(prompt ? 7 : 5).substring(0, 768);
    offset = 0;
    ack(storage && nv.putString("file", line) ? "File pinned" : "File in RAM only");
  } else if (line.startsWith("RESULT ")) {
    result = line.substring(7);
    offset = 0;
    notice = result.substring(0, 27);
    dirty = true;
  }
}
void bodyLine(String line) {
  if (line.startsWith("MX1 ID ")) {
    auto old = dock.body;
    dock.hello(line.c_str() + 7, millis());
    if (old != dock.body) {
      sample = "";
      ack(String("Body ") + bodyId());
    }
  } else if (dock.running && line.startsWith(String("MX1 VALUE ") + bodyId() + " ")) {
    sample = line.substring(11 + strlen(bodyId()), 60);
    if (screen == Machine)
      dirty = true;
  }
}
struct LineReader {
  String buf;
  bool reject = false;
  void pump(Stream &port, void (*process)(String), unsigned limit) {
    for (int i = 0; i < 128 && port.available(); i++) {
      int ch = port.read();
      if (ch == '\n') {
        if (!reject && buf.length())
          process(buf);
        reject = false;
        buf = "";
      } else if (ch != '\r') {
        if (ch < 32 || ch > 126 || buf.length() >= limit)
          reject = true;
        if (!reject)
          buf += (char)ch;
      }
    }
  }
} usbInput, uartInput;
void setup() {
  Serial.begin(115200);
  Serial0.begin(115200, SERIAL_8N1, 44, 43);
  Wire.begin(15, 14);
  WallClock::restore();
  pinMode(9, OUTPUT);
  digitalWrite(9, LOW);
  delay(10);
  digitalWrite(9, HIGH);
  delay(150);
  displayOk = lcd.begin();
  if (displayOk)
    lcd.setBrightness(120);
  storage = nv.begin("orbit", false);
  if (storage) {
    String args = nv.getString("program", "");
    int sep = args.indexOf(' ');
    if (sep > 0)
      dock.program.parse(identity(args.substring(0, sep).c_str()), args.c_str() + sep + 1);
    String file = nv.getString("file", "");
    prompt = file.startsWith("PROMPT ");
    note = file.substring(prompt ? 7 : 5);
  }
  draw();
}
void loop() {
  if (displayOk && !dimmed && millis() - lastTouch > 30000) {
    lcd.setBrightness(22);
    dimmed = true;
  }
  auto before = dock.body;
  dock.expire(millis());
  if (before != dock.body) {
    sample = "";
    ack("Body lost - stopped");
  }
  uartInput.pump(Serial0, bodyLine, 96);
  usbInput.pump(Serial, desktopLine, 800);
  if (auto sensor = dock.poll(millis()))
    Serial0.printf("MX1 READ %s %s\n", bodyId(), sensor);
  if (millis() - beat >= 1000) {
    Serial.printf("ORBIT1 body=%s loaded=%s loop=%s reads=%lu %s\n", bodyId(), loaded(),
                  dock.running ? "running" : "idle", (unsigned long)dock.reads, sample.c_str());
    beat = millis();
  }
  static uint32_t scanned = 0;
  if (millis() - scanned >= 30) {
    scanTouch();
    scanned = millis();
  }
  Memo::Mode previous = memo.mode;
  memo.tick();
  if (memo.mode != previous)
    dirty = true;
  if (dirty || ((screen == Home || screen == Timer) && millis() - frame >= 1000))
    draw();
  delay(2);
}
