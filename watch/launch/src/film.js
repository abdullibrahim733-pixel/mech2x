import { studio, mix, ease, clamp } from "./studio.js";
import "@fontsource-variable/inter";
import "@fontsource-variable/space-grotesk";
const isVertical = location.search.includes("vertical");
const W = isVertical ? 1080 : 1920,
  H = isVertical ? 1920 : 1080,
  ink = "#171818",
  orange = "#ff5b1b",
  paper = "#f7f7f4",
  white = "#ffffff",
  ash = "#a5abaa",
  gray = "#636962";
const path = "/watch/launch/assets/",
  UI = ["Attach", "Deploy", "Run", "Stop"];
let paint,
  frames,
  images = {},
  g;
const pi = Math.PI,
  { sin, cos } = Math;
const exp = (x) => 1 - (1 - clamp(x)) ** 4;
const range = (t, a, b) => clamp((t - a) / (b - a));
function font(size, weight, kind = "body") {
  g.font =
    weight +
    " " +
    size +
    "px " +
    {
      body: '"Inter Variable",sans-serif',
      display: '"Space Grotesk Variable",sans-serif',
      mono: '"Adwaita Mono",monospace',
    }[kind];
  g.letterSpacing =
    (kind === "mono"
      ? size * 0.038
      : kind === "display"
        ? -size * 0.067
        : -size * 0.025) + "px";
}
function text(
  s,
  x,
  y,
  size,
  col = ink,
  weight = 550,
  kind = "body",
  align = "left",
) {
  g.save();
  font(size, weight, kind);
  g.fillStyle = col;
  g.textAlign = align;
  g.fillText(s, x, y);
  g.restore();
}
function title(s, x, y, size, col, t, delay = 0, align = "left") {
  const a = exp((t - delay) / 0.74);
  if (!a) return;
  g.save();
  g.beginPath();
  g.rect(0, y - size * 1.08, W, 1.39 * size);
  g.clip();
  text(s, x, y + (1 - a) * size * 1.38, size, col, 615, "display", align);
  g.restore();
}
function rect(x, y, w, h, c, r = 0) {
  g.fillStyle = c;
  g.beginPath();
  g.roundRect(x, y, w, h, r);
  g.fill();
}
function line(x, y, u, v, col, d = 2) {
  g.beginPath();
  g.moveTo(x, y);
  g.lineTo(u, v);
  g.strokeStyle = col;
  g.lineWidth = d;
  g.stroke();
}
function dot(x, y, r, c) {
  g.fillStyle = c;
  g.beginPath();
  g.arc(x, y, Math.max(0, r), 0, pi * 2);
  g.fill();
}
function circle(x, y, r, col, w = 2, a = 0, b = pi * 2) {
  g.strokeStyle = col;
  g.beginPath();
  g.arc(x, y, r, a, b);
  g.lineWidth = w;
  g.stroke();
}
function alpha(a, f) {
  g.save();
  g.globalAlpha *= clamp(a);
  f();
  g.restore();
}
function ground(night = false, x = 1260, y = 430) {
  let grd = g.createRadialGradient(x, y, 30, x, y, 1570);
  grd.addColorStop(0, night ? "#363738" : "#ffffff");
  grd.addColorStop(0.55, night ? "#18191a" : "#f3f3ef");
  grd.addColorStop(1, night ? "#0d0e0f" : "#dfdfdb");
  rect(0, 0, W, H, grd);
}
function logo(x, y, w, dark = false) {
  g.save();
  g.translate(x, y);
  g.scale(w / 56, w / 56);
  g.fillStyle = dark ? paper : ink;
  g.fill(
    new Path2D(
      "M1 31C2 21 10 10 17 5c4-3 8-2 10 3l1 3 1-3c2-5 6-6 10-3 7 5 15 16 16 26 .7 8-5 10-10 4L33 19l-5 12-5-12-12 16C6 41 .3 39 1 31Z",
    ),
  );
  dot(28, 36, 3.5, orange);
  g.restore();
}
function brand(dark = false, x = 94, y = 79) {
  logo(x, y - 32, 52, dark);
  text("MECH2X", x + 68, y, 30, dark ? white : ink, 720, "display");
}
function tag(s, x, y, t, night = false) {
  const a = exp(t / 0.46);
  alpha(a, () => {
    dot(x + 8, y - 8, 7.7, orange);
    text(
      s,
      x + 32 + (1 - a) * 37,
      y,
      23,
      night ? "#d4d6d4" : "#414343",
      550,
      "mono",
    );
  });
}
function orbit(x, y, r, t, night = false, amount = 1) {
  const c = night ? "#ffffff1c" : "#1515151f";
  circle(x, y, r, c, 1.5);
  for (let i = 0; i < 120; i++) {
    const a = (pi * 2 * i) / 120 + t * 0.11,
      d = i % 5 ? 6 : 16;
    line(
      x + cos(a) * (r - d),
      y + sin(a) * (r - d),
      x + cos(a) * r,
      y + sin(a) * r,
      c,
      1.9,
    );
  }
  const a = t * 0.98;
  circle(x, y, r, orange, 3.6, a - 1.34 * amount, a);
  dot(x + r * cos(a), y + r * sin(a), 7, orange);
}
function pool(x, y, w, h, a = 0.2) {
  g.save();
  g.translate(x, y);
  g.scale(w, h);
  let l = g.createRadialGradient(0, 0, 0, 0, 0, 1);
  l.addColorStop(0, "rgba(15,14,13," + a + ")");
  l.addColorStop(0.62, "rgba(18,17,16," + a * 0.34 + ")");
  l.addColorStop(1, "rgba(24,23,23,0)");
  rect(-1, -1, 2, 2, l);
  g.restore();
}
function intro(t) {
  const arm = t < 2,
    k = arm ? t : t - 2,
    p = range(k, 0, 2);
  ground(false, 1140, 355);
  let x = 1285 - 65 * p;
  orbit(x, 504, 403, k * 0.62);
  pool(x, 854, 410, 61, 0.19);
  const size = (arm ? 51 : 43) + (arm ? 11 : 5) * (1 - exp(k / 0.85)) + p * 4;
  paint(
    g,
    arm ? "arm" : "rover",
    t,
    p,
    x,
    535,
    size,
    arm ? -23 + 42 * p : 53 - 33 * p,
    arm ? 18 + 6 * p : 25 - 7 * p,
    arm ? [0, 19, 0] : [0, 10, 0],
  );
  brand();
  tag(arm ? "BUILD   /   01" : "BUILD   /   02", 100, 357, k);
  title(arm ? "Robotic" : "Mobile", 92, 526, 157, ink, k + 0.03);
  title(arm ? "arm." : "rover.", 92, 674, 157, ink, k, 0.09);
  line(100, 776, 100 + 475 * exp(k / 0.83), 776, "#24252535");
  alpha(ease(k, 0.3, 0.75), () =>
    text(arm ? "Joint monitor" : "Range sensor", 100, 836, 39, gray, 470),
  );
  for (let j = 0; j < 2; j++)
    rect(
      106 + j * 69,
      981,
      56,
      6,
      (arm ? 0 : 1) === j ? orange : "#25252435",
      2,
    );
}
function screen(x, y, t, i) {
  const a = exp(t / 0.5);
  g.save();
  g.translate(x, y + 100 * (1 - a));
  g.scale(0.9 + a * 0.1, 0.9 + a * 0.1);
  g.globalAlpha *= a;
  rect(-350, -187, 700, 374, "#3e4041", 28);
  rect(-348, -185, 696, 370, "#202123", 27);
  for (let j = 0; j < 3; j++)
    dot(-313 + j * 24, -146, 6, j ? "#636665" : orange);
  text(
    i ? "rover.ui" : "arm.ui",
    298,
    -134,
    27,
    "#cdd0cc",
    500,
    "mono",
    "right",
  );
  line(-348, -105, 348, -105, "#ffffff22");
  text(i ? "Range" : "Angle", -304, -32, 32, ash);
  text(i ? "2.6 m" : "32°", -306, 73, 96, white, 520, "display");
  for (let j = 0; j < 30; j++) {
    const h =
      16 +
      122 * (0.5 + 0.35 * sin(j * 0.28 + t * 3) + 0.15 * cos(j * 1.04 + t * 2));
    rect(-41 + j * 11.6, 84 - h, 6, h, j > 23 ? orange : "#efefeb", 3);
  }
  line(-307, 113, 307, 113, "#ffffff22");
  text("Read   /   Plot   /   Repeat", -305, 157, 23, ash, 460, "mono");
  g.restore();
}
function duplicate(t) {
  const k = t - 4;
  ground(true, 945, 564);
  brand(true);
  title("Same dashboard.", 960, 336, 133, paper, k, 0, "center");
  screen(960 - mix(0, 395, ease(k, 0.42, 1.33)), 644, k, 0);
  if (k > 0.64) screen(960 + 395 * ease(k, 0.62, 1.33), 644, k - 0.64, 1);
  const wipe = ease(t, 6.8, 7.13);
  if (wipe > 0) {
    dot(960, 556, wipe * 1170, orange);
    g.save();
    g.beginPath();
    g.arc(960, 556, wipe * 1170, 0, pi * 2);
    g.clip();
    title("Again.", 960, 641, 267, ink, t, 6.96, "center");
    g.restore();
  }
}
function reveal(t) {
  const k = t - 8,
    u = range(k, 0, 4);
  ground(true, 550, 440);
  const a = ease(k, 0, 2.24);
  orbit(501, 530, 461, 1.65 + k, true);
  paint(
    g,
    "wrist",
    t,
    u,
    528,
    527,
    38 + 60 * a + u * 6,
    61 - 37 * a - u * 10,
    20 + 33 * a + u * 5,
    [0, 9, 0],
    -18 + 14 * u,
    true,
  );
  const v = 1 - ease(t, 11.55, 12);
  alpha(v, () => {
    tag("THE QUESTION", 1053, 324, k - 1.12, true);
    title("What if you", 1041, 484, 132, white, k, 1.12);
    title("could", 1041, 617, 132, white, k, 1.35);
    title("wear it?", 1041, 749, 132, orange, k, 1.66);
  });
}
function hero(t) {
  const k = t - 12,
    p = range(k, 0, 4);
  ground();
  const x = 1348 - 114 * p;
  orbit(x, 527, 441, k * 0.5);
  paint(
    g,
    "wrist",
    t,
    p,
    x,
    545,
    79 + 10 * p,
    36 - 37 * p,
    53 + 17 * p,
    [0, 8, 0],
    -16 + 13 * p,
  );
  brand();
  tag("W1   /   DEVELOPER PROTOTYPE", 103, 366, k - 0.05);
  title("Orbit", 88, 568, 212, ink, k);
  title("One.", 88, 756, 212, orange, k, 0.18);
  alpha(ease(k, 0.5, 1.1), () =>
    text("A modular smartwatch", 103, 846, 49, ink, 490),
  );
}
function transfer(t) {
  const k = t - 16,
    u = range(k, 0, 6);
  ground(false, 990, 451);
  const v = ease(t, 17.95, 20.57);
  const size = 120 + 76 * (ease(k, 0.4, 2) - ease(k, 3.7, 5.81));
  const tx = mix(-41, 44, v);
  const az = 14 - 41 * u,
    el = 54 - 15 * sin(u * pi);

  const cx = 952,
    cy = 533;
  paint(
    g,
    "transfer",
    t,
    u,
    cx,
    cy,
    size,
    az,
    el,
    [tx, 10, 0],
    4 * cos(u * pi),
  );
  const i = k < 1.33 ? 0 : k < 3.6 ? 1 : k < 4.9 ? 2 : 3;
  const times = [0, 1.33, 3.6, 4.9];
  const st = k - times[i],
    right = i < 2;
  let left = right ? 95 : 1818,
    align = right ? "left" : "right";
  // Switch sides as the camera tracks the module.
  tag("0" + (i + 1) + "   /   CONCEPT DEMO", right ? 96 : 1490, 100, st);
  title(
    ["Release.", "Lift.", "Dock.", "Lock."][i],
    left,
    957,
    110,
    ink,
    st,
    0,
    align,
  );
  text(
    t < 16.31 ? "POWER DOWN" : t < 21.77 ? "POWER OFF" : "POWER ON",
    right ? 101 : 1816,
    1016,
    25,
    gray,
    500,
    "mono",
    align,
  );
}
function contacts(t) {
  const k = t - 22,
    u = range(k, 0, 2.56);
  ground(true, 1280, 540);
  orbit(1288, 526, 416, k, true);
  paint(
    g,
    "pcb",
    t,
    u,
    1290,
    534,
    41 - 4 * u,
    49 - 48 * u,
    21 - 10 * u,
    [0, 3, 0],
    -15 + 16 * u,
    true,
  );
  brand(true);
  tag("W1   /   DATA ONLY", 103, 334, k, true);
  title("Four", 95, 515, 154, white, k);
  title("contacts.", 95, 670, 154, white, k, 0.12);
  alpha(ease(k, 0.37, 0.92), () => {
    text("TX    RX    GND    GND", 101, 798, 36, orange, 520, "mono");
    text("3.3 V UART", 103, 865, 34, ash);
  });
}
function station(t) {
  const k = t - 24.5,
    u = range(k, 0, 2.5);
  ground(true, 1208, 358);
  paint(
    g,
    "station",
    t,
    u,
    1261,
    505,
    62 - 2 * u,
    29 - 25 * u,
    37 - 15 * u,
    [0, 19, 0],
    0,
    true,
  );
  brand(true);
  tag("SERIAL   /   SIMULATION", 100, 346, k, true);
  title("Body ID", 92, 494, 131, white, k);
  let rows = ["MX1 ID arm", "MX1 READ arm joints"];
  for (let i = 0; i < 2; i++) {
    const step = range(k, 0.25 + i * 0.64, 0.84 + i * 0.7);
    if (!step) continue;
    let a = rows[i].slice(0, Math.ceil(step * rows[i].length));
    text(i ? "TX" : "RX", 105, 608 + 70 * i, 29, orange, 500, "mono");
    text(a, 186, 609 + 70 * i, 35, white, 520, "mono");
  }
  alpha(ease(k, 1.5, 1.82), () =>
    text("115200 baud   /   8N1", 103, 806, 29, ash, 450, "mono"),
  );
}
function read(t) {
  const arm = t < 29.5,
    k = t - (arm ? 27 : 29.5),
    p = k / 2.5;
  ground(false, 1240, 406);
  orbit(1284, 520, 411, t);
  pool(1285, 866, 405, 58, 0.19);
  paint(
    g,
    arm ? "arm" : "rover",
    t,
    p,
    1286,
    534,
    (arm ? 56 : 42) - p * 3,
    arm ? 44 - 37 * p : 12 + 31 * p,
    arm ? 28 - 15 * p : 15 + 12 * p,
    arm ? [0, 19, 0] : [0, 10, 0],
  );
  brand();
  tag(arm ? "ROBOTIC ARM   /   JOINTS" : "ROVER   /   RANGE", 102, 315, k);
  if (arm) {
    title("Joint angles", 94, 445, 111, ink, k);
    let vals = [32, 80, 15];
    vals.forEach((n, j) => {
      const a = exp((k - 0.09 * j) / 0.9),
        x = 191 + j * 224;
      circle(x, 629, 91, "#d4d5d2", 7, 0.77 * pi, 2.24 * pi);
      circle(
        x,
        629,
        91,
        orange,
        7,
        0.77 * pi,
        0.77 * pi + ((pi * 1.47 * n) / 100) * a,
      );
      text(Math.round(n * a) + "°", x, 650, 68, ink, 570, "display", "center");
      text("J0" + (j + 1), x, 772, 23, gray, 520, "mono", "center");
    });
  } else {
    title("Distance", 94, 445, 111, ink, k);
    text((2.6 * exp(k / 0.93)).toFixed(1), 88, 681, 216, ink, 570, "display");
    text("m", 411, 679, 115, orange, 580, "display");
    for (let j = 0; j <= 40; j++) {
      let x = 106 + j * 14.7;
      line(
        x,
        769,
        x,
        769 - (j % 5 === 0 ? 45 : 21),
        j < 27 * exp(k / 0.93) ? orange : "#90918e",
        3,
      );
    }
  }
  text("SIMULATED READING", 102, 980, 21, gray, 540, "mono");
}
function platform(t) {
  let k = t - 32;
  ground(true, 1295, 531);
  const z = ease(k, 1.04, 2.12);
  const cx = 960,
    cy = 539 - 28 * z,
    a = 0.99 + 1.47 * z;
  const px = mix(640, 946, z),
    py = mix(434, 729, z);
  const x = cx - a * px,
    y = cy - a * py;
  let cuts = [2.44, 3.73, 4.97],
    idx = cuts.filter((c) => c <= k).length;
  const entering = exp(k / 0.58);
  g.save();
  g.translate(0, 165 * (1 - entering));
  g.globalAlpha = clamp(k / 0.25);
  const w = mix(1265, 1456, z),
    h = mix(855, 508, z),
    top = cy - h / 2,
    left = (W - w) / 2;
  rect(left, top, w, h, "#f6f6f4", 34);
  g.beginPath();
  g.roundRect(left, top, w, h, 34);
  g.clip();
  g.drawImage(images[UI[idx]], x, y, 1280 * a, 868 * a);
  const targets = frames.map(({ rect: r }) => [
    r.x + r.width * 0.58,
    r.y + r.height * 0.68,
  ]);
  let cursor = [759, 447];
  for (let j = 0; j < 3; j++) {
    cursor = cursor.map((n, i) =>
      mix(n, targets[j][i], ease(k, cuts[j] - 1.04, cuts[j] - 0.08)),
    );
  }
  let mx = x + cursor[0] * a,
    my = y + cursor[1] * a;
  g.save();
  g.translate(mx, my);
  for (const c of cuts)
    if (k >= c && k < c + 0.48) {
      let f = (k - c) / 0.48;
      alpha(1 - f, () => circle(0, 0, 15 + f * 75, orange, 6));
    }
  g.shadowColor = "#0006";
  g.shadowBlur = 11;
  g.fillStyle = orange;
  g.strokeStyle = white;
  g.lineWidth = 3.8;
  g.lineJoin = "round";
  let cur = new Path2D("M0 0 L16 50 L24 33 L37 53 L46 47 L32 28 L52 25 Z");
  g.fill(cur);
  g.stroke(cur);
  g.restore();
  g.restore();
  brand(true, 70, 67);
  text("Try the browser demo", 1841, 72, 40, white, 590, "display", "right");
  alpha(ease(k, 1.37, 2), () => {
    for (let i = 0; i < 3; i++) {
      let x = 422 + i * 405,
        y = 921,
        focus = i === Math.min(idx, 2);
      let c = focus ? orange : i < idx ? white : ash;
      circle(x, y - 16, 31, c, 3);
      text("0" + (i + 1), x, y - 6, 28, c, 540, "mono", "center");
      text(UI[i], x + 54, y, 54, c, 575, "display");
      if (i < 2) line(x + 268, y - 16, x + 335, y - 16, "#ffffff55", 3);
    }
  });
}
function files(t) {
  let k = t - 38,
    p = k / 4.65,
    a = ease(k, 0, 1.65) - ease(k, 3.46, 4.73);
  ground(false, 1220, 424);
  paint(
    g,
    "exploded",
    t,
    p,
    1275,
    545,
    97 + 53 * a,
    36 - 35 * p,
    30 - 11 * a,
    [0, 6 + 29 * a, 0],
    -11 + 10 * p,
  );
  brand();
  tag("ON GITHUB   /   MECH2X", 103, 284, k);
  const labels = ["Firmware", "KiCad PCB", "3D models"];
  for (let i = 0; i < 3; i++) {
    let sub = k - [0.38, 1.32, 2.27][i];
    if (sub < 0) continue;
    title(labels[i], 98, 437 + 132 * i, 110, ink, sub);
  }
  alpha(ease(k, 2.68, 3.24), () => {
    line(103, 796, 704, 796, "#29292533");
    text("ESP32-S3   /   STEP   /   BLENDER", 102, 852, 26, gray, 450, "mono");
  });
}
function end(t) {
  const k = t - 42.58,
    p = k / 5.42;
  ground(true, 410, 446);
  orbit(466, 532, 398, t * 0.45, true);
  paint(
    g,
    "wrist",
    t,
    p,
    460,
    539,
    79 + 13 * exp(k / 3),
    34 - 23 * p,
    58 + 12 * p,
    [0, 8, 0],
    -19 + 3 * p,
    true,
  );
  brand(true, 971, 145);
  title("Orbit One", 958, 323, 149, white, k);
  title("What will you build next?", 967, 416, 60, orange, k, 0.23);
  alpha(ease(k, 0.25, 0.82), () => {
    let x = 973,
      y = 502,
      size = 304;
    rect(x - 4, y - 4, size + 8, size + 8, white, 16);
    g.imageSmoothingEnabled = false;
    g.drawImage(images.link, x, y, size, size);
    text("Scan to try", 1330, 610, 56, paper, 570, "display");
    text("the simulator.", 1330, 677, 56, paper, 570, "display");
    text("No hardware required.", 1332, 746, 30, ash, 450);
    text(
      "abdullibrahim733-pixel.github.io/mech2x/",
      969,
      925,
      32,
      white,
      510,
      "mono",
    );
  });
}
function transition(t, time, duration = 0.34) {
  let a = (t - time + duration / 2) / duration;
  if (a <= 0 || a >= 1) return;
  let x = mix(-1230, 3440, a);
  g.save();
  g.translate(x, 0);
  g.transform(1, 0, -0.26, 1, 0, 0);
  rect(-1150, 0, 2300, H, orange);
  rect(-1170, 0, 8, H, orange);
  g.restore();
}
function renderFrame(t) {
  g.save();
  if (t < 4) intro(t);
  else if (t < 8) duplicate(t);
  else if (t < 12) reveal(t);
  else if (t < 16) hero(t);
  else if (t < 22) transfer(t);
  else if (t < 24.5) contacts(t);
  else if (t < 27) station(t);
  else if (t < 32) read(t);
  else if (t < 38) platform(t);
  else if (t < 42.58) files(t);
  else end(t);
  for (const n of [4, 12, 22, 32, 38, 42.58])
    transition(t, n, n === 12 ? 0.44 : 0.29);
  g.restore();
}
export async function init() {
  let canvas = (window.frameCanvas = document.createElement("canvas"));
  canvas.width = W;
  canvas.height = H;
  document.body.append(canvas);
  g = canvas.getContext("2d", { alpha: false });
  frames = await (await fetch(path + "screen.json")).json();
  await Promise.all(
    [...UI, "link"].map(async (s) => {
      const i = new Image();
      i.src = path + s + ".png";
      await i.decode();
      images[s] = i;
    }),
  );
  await Promise.all(
    ['600 40px "Space Grotesk Variable"', '500 40px "Inter Variable"'].map(
      (f) => document.fonts.load(f),
    ),
  );
  await document.fonts.ready;
  paint = await studio(W, H);
  window.renderFrame = isVertical ? portrait : renderFrame;
}

// The short edit is composed vertically. Keep live text clear of the top and bottom bars.
function portrait(t) {
  g.save();
  if (t < 4.25) {
    const p = t / 4.25,
      s = ease(t, 0.04, 1.44);
    ground(true, 590, 560);
    orbit(520, 615, 439, t, true);
    paint(
      g,
      "wrist",
      12 + t,
      p,
      520,
      610,
      108 + 68 * s + 8 * p,
      48 - 39 * p,
      32 + 23 * s + 8 * p,
      [0, 9, 0],
      -23 + 9 * p,
      true,
    );
    const grad = g.createLinearGradient(0, 907, 0, 1290);
    grad.addColorStop(0, "#12131400");
    grad.addColorStop(0.94, "#121314");
    rect(0, 901, W, H - 901, grad);
    tag("W1   /   DEVELOPER PROTOTYPE", 82, 1230, t - 0.09, true);
    title("Orbit One", 67, 1415, 184, white, t, 0.11);
    title("A modular smartwatch", 79, 1520, 70, paper, t, 0.76);
    title("for developers.", 79, 1598, 70, orange, t, 1.06);
  } else if (t < 8.75) {
    const p = (t - 4.25) / 4.5,
      u = 16 + p * 6;
    const move = ease(p, 0.28, 0.77);
    ground(false, 496, 1010);
    paint(
      g,
      "transfer",
      u,
      p,
      505,
      1003,
      249 + 30 * sin(pi * p) - 36 * move,
      -66 + 6 * p,
      55 - 12 * sin(pi * p),
      [mix(-10, 39, move), 8, 0],
      3,
    );
    brand(false, 81, 166);
    const next = p > 0.54,
      b = next ? t - 6.68 : t - 4.25;
    title(next ? "To the robot." : "From the wrist.", 72, 350, 120, ink, b);
    tag(
      "CONCEPT DEMO   /   " +
        (u < 16.31 ? "POWER DOWN" : u < 21.77 ? "POWER OFF" : "POWER ON"),
      83,
      430,
      b,
    );
    const idx = u < 17.33 ? 0 : u < 19.6 ? 1 : u < 20.9 ? 2 : 3;
    const foot = g.createLinearGradient(0, 1320, 0, 1540);
    foot.addColorStop(0, "#f5f5f100");
    foot.addColorStop(1, "#f5f5f1");
    rect(0, 1320, W, H - 1320, foot);
    const tags = ["Release", "Lift", "Dock", "Lock"];
    let dx = [70, 365, 553, 775];
    tags.forEach((s, j) => {
      const y = 1606;
      text(s, dx[j], y, 55, idx === j ? ink : gray, 575, "display");
      rect(
        dx[j],
        y + 31,
        [214, 111, 150, 140][j],
        8,
        j <= idx ? orange : "#d8d8d5",
        4,
      );
    });
  } else if (t < 13.75) {
    const arm = t < 11.25,
      k = t - (arm ? 8.75 : 11.25),
      p = k / 2.5;
    ground(false, 552, 680);
    orbit(529, 825, 434, t);
    pool(518, 1202, 422, 62, 0.18);
    paint(
      g,
      arm ? "arm" : "rover",
      t,
      p,
      521,
      833,
      (arm ? 95 : 78) - p * 4,
      arm ? 33 - 42 * p : 19 + 29 * p,
      arm ? 18 + 6 * p : 24 - 8 * p,
      arm ? [0, 19, 0] : [0, 10, 0],
    );
    brand(false, 81, 166);
    title(arm ? "Robotic arm" : "Mobile rover", 75, 326, 127, ink, k);
    tag(
      arm ? "SIMULATED   /   JOINT ANGLES" : "SIMULATED   /   DISTANCE",
      80,
      1386,
      k,
    );
    if (arm) {
      [32, 80, 15].forEach((n, j) => {
        const a = exp((k - 0.08 * j) / 0.93),
          x = 194 + j * 306;
        circle(x, 1569, 106, "#d4d5d2", 9, 0.77 * pi, 2.24 * pi);
        circle(
          x,
          1569,
          106,
          orange,
          9,
          0.77 * pi,
          0.77 * pi + ((pi * 1.47 * n) / 100) * a,
        );
        text(
          Math.round(n * a) + "°",
          x,
          1592,
          78,
          ink,
          570,
          "display",
          "center",
        );
      });
    } else {
      const v = exp(k / 1.05);
      text((2.6 * v).toFixed(1) + " m", 74, 1614, 172, ink, 570, "display");
      for (let i = 0; i <= 22; i++) {
        let x = 536 + i * 18;
        line(
          x,
          1618,
          x,
          1618 - (i % 4 === 0 ? 107 : 58),
          i < 17 * v ? orange : "#a3a6a5",
          6,
        );
      }
    }
  } else {
    const k = t - 13.75,
      p = k / 6.75;
    ground(true, 560, 590);
    let a = 38 + Math.min(4.78, k * 0.94),
      lift = ease(a, 38, 39.6) - ease(a, 41.46, 42.73);
    orbit(511, 598, 421, t * 0.38, true);
    paint(
      g,
      "exploded",
      a,
      p,
      514 - 86 * lift,
      599,
      186 + 113 * lift,
      -22 + 54 * p,
      52 - 30 * lift,
      [0, 8 + 27 * lift, 0],
      -5,
      true,
    );
    brand(true, 80, 161);
    let late = k >= 2.13;
    if (!late) {
      title("Try it in", 76, 1197, 109, white, k);
      title("your browser.", 76, 1304, 109, orange, k, 0.08);
    } else {
      title("What will you", 76, 1197, 109, white, k, 2.13);
      title("build next?", 76, 1304, 109, orange, k, 2.24);
    }
    alpha(ease(k, 0.05, 0.59), () => {
      rect(76, 1383, 255, 255, white, 14);
      g.imageSmoothingEnabled = false;
      g.drawImage(images.link, 79, 1386, 249, 249);
      text("Orbit One", 369, 1454, 75, white, 599, "display");
      text("Scan for the simulator", 373, 1524, 44, paper, 475);
      text("abdullibrahim733-pixel.github.io", 374, 1581, 27, ash, 500, "mono");
      text("/mech2x/", 374, 1619, 27, ash, 500, "mono");
    });
  }
  for (const n of [4.25, 8.75, 13.75]) {
    const progress = (t - n + 0.16) / 0.32;
    if (progress <= 0 || progress >= 1) continue;
    g.save();
    g.translate(mix(-875, 2360, progress), 0);
    g.transform(1, 0, -0.2, 1, 0, 0);
    rect(-825, 0, 1650, H, orange);
    rect(-845, 0, 9, H, orange);
    g.restore();
  }
  g.restore();
}
