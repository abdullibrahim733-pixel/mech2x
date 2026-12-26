import * as T from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
const $ = (s) => document.querySelector(s);
const views = [
  [
    "Transfer",
    "Wrist to robot",
    "Slide out the orange fork. Lift the watch and its keyed sled together. Lower them into the robot receiver, press to the stop and slide the fork back in.",
    [
      "Travel",
      "44 mm pull",
      "Power",
      "Both sides off",
      "Retention",
      "Bench only",
    ],
    "The wrist stays passive. The dark plate represents your robot. A real body needs a separate controller, ground and 3.3 V UART.",
  ],
  [
    "Wrist",
    "Pearl shell",
    "Keep the Waveshare case, display, microphones and battery. Add a soft fluted wrap and a thin sled under the watch. The strap attaches to the new receiver.",
    [
      "Donor",
      "42 × 50.8 mm",
      "Cowl",
      "45.8 × 54.6 mm",
      "Wrist thickness",
      "19.2 mm",
    ],
    "The 22 mm band and face are design studies. Check openings, adhesive and strap fit on a real sample. The added thickness makes this a large watch.",
  ],
  [
    "Exploded",
    "Inside the kit",
    "Separate the pearl wrap, sealed donor, bonding film, contact board, keyed sled, orange fork, socket and spring board. Drag the slider to reassemble.",
    [
      "PCB",
      "24 × 24 × 1.6 mm",
      "Robot mount",
      "32 × 38 mm",
      "Sled",
      "38 × 44 × 3.5 mm",
    ],
    "The donor is a reference envelope. Opening it to reach the UART pads is a separate operation. Confirm a safe cable exit and strain relief before modifying it.",
  ],
  [
    "Contacts",
    "Four contacts",
    "The watch board on the left is flipped to show its flat lands. Their mates are spring pins on the robot. The two boards share one KiCad layout. Align both +Y marks.",
    [
      "A · GPIO43",
      "Watch TX → RX",
      "B · GPIO44",
      "Watch RX ← TX",
      "P3 and P4",
      "Common ground",
    ],
    "3.3 V signals only. USB-C remains the charge and service port. No power, seat detection or hot-plug support on these contacts.",
  ],
  [
    "Robot",
    "Docked brain",
    "Each robot keeps its own socket, pin board and controller. The watch carries the interface and stored program. After power-up, verify the reported body and press Run.",
    [
      "Serial link",
      "115200 · 8N1",
      "Pin working gap",
      "3.00 mm nominal",
      "Plate holes",
      "4 × Ø3.4 mm",
    ],
    "The demo reads sensor values. Keep motors disconnected. There is no anti-slide detent or safety interlock. Prove retention, contact travel and vibration first.",
  ],
];
let mode = 0,
  playing = false,
  time = 0;
const stage = $(".stage"),
  canvas = new T.WebGLRenderer({ antialias: true, alpha: true });
stage.prepend(canvas.domElement);
canvas.setPixelRatio(Math.min(devicePixelRatio, 2));
canvas.toneMapping = T.ACESFilmicToneMapping;
canvas.toneMappingExposure = 0.87;
const cam = new T.OrthographicCamera(-100, 100, 100, -100, 0.1, 1600),
  ctl = new OrbitControls(cam, canvas.domElement);
ctl.minZoom = 0.5;
ctl.maxZoom = 6;
ctl.enablePan = false;
const scene = new T.Scene(),
  room = new RoomEnvironment(),
  env = new T.PMREMGenerator(canvas);
scene.environmentIntensity = 0.54;
scene.environment = env.fromScene(room, 0.04).texture;
room.dispose();
env.dispose();
const light = new T.DirectionalLight(0xfff8ef, 2.0);
light.position.set(-120, 190, 90);
scene.add(light, new T.HemisphereLight(0xffffff, 0x888888, 0.27));
const glb = Uint8Array.from(atob($("#model").textContent), (c) =>
  c.charCodeAt(0),
);
const groups = {},
  sl = $("input");
const zones = "donor dial skin tape sled watchpcb".split(" ");
const set = (g, x = 0, y = 0, z = 0) => {
  groups[g].position.set(x, z, -y);
};
function reset() {
  const [x, y, z, h] = [
    [42, 139, 100, 13],
    [62, 150, 87, 6],
    [72, 74, 151, 27],
    [7, 144, 110, 0],
    [96, 124, 130, 3],
  ][mode];
  ctl.target.set(0, h, 0);
  cam.position.set(x * 2, y * 2 + h, z * 2);
  cam.zoom = 1;
  cam.updateProjectionMatrix();
  ctl.update();
  resize();
}
function resize() {
  const w = stage.clientWidth,
    h = stage.clientHeight,
    k = w / h;
  const size = Math.max(
    [202, 102, 123, 83, 98][mode] / k,
    [157, 119, 153, 66, 96][mode],
  );
  cam.top = size / 2;
  cam.bottom = -size / 2;
  cam.right = (size * k) / 2;
  cam.left = -cam.right;
  cam.updateProjectionMatrix();
  canvas.setSize(w, h, false);
  draw();
}
function draw() {
  canvas.render(scene, cam);
}
function move() {
  const a = Number(sl.value) / 1000;
  $("#progress").textContent = Math.round(a * 100) + "%";
  for (const [g, o] of Object.entries(groups)) {
    o.visible = true;
    o.rotation.set(0, 0, 0);
    set(g);
  }
  const hide = (s) => s.split(" ").forEach((g) => (groups[g].visible = false));
  if (mode === 0) {
    const tween = (start, end) => T.MathUtils.smoothstep(a, start, end);
    const lift = tween(0.17, 0.34) - tween(0.64, 0.82),
      travel = tween(0.33, 0.66);
    for (const g of ["wrist", "strap"]) set(g, -54);
    for (const g of ["mount", "dock", "bodypcb", "tips"])
      set(g, 54, 0, g === "tips" ? Math.min(0.49, lift * 30) : 0);
    zones.forEach((g) => set(g, -54 + 108 * travel, 0, 30 * lift));
    set(
      "fork",
      -54 + 44 * tween(0, 0.17) + 108 * travel - 44 * tween(0.82, 1),
      0,
      11 * lift,
    );
  } else if (mode === 1) {
    hide("dock bodypcb tips mount");
    set("skin", 0, 0, 22 * a);
    set("fork", 44 * a);
  } else if (mode === 2) {
    hide("strap wrist");
    for (const [g, h] of Object.entries({
      skin: 73,
      donor: 51,
      dial: 51,
      tape: 45,
      watchpcb: 34,
      sled: 22,
      dock: 11,
      tips: 0.49,
      mount: -10,
    }))
      set(g, 0, 0, h * a);
    set("fork", 34 * a, 0, 22 * a);
  } else if (mode === 3) {
    hide("mount strap wrist dock fork donor dial skin tape sled");
    set("watchpcb", -18 * a, 0, 0.4 * a);
    groups.watchpcb.rotation.z = Math.PI * a;
    set("bodypcb", 18 * a);
    set("tips", 18 * a, 0, 0.49 * a);
  } else {
    hide("wrist strap");
    set("fork", 44 * Math.min(1, a * 3));
    zones.forEach((g) => set(g, 0, 0, 28 * Math.max(0, a - 0.34)));
    set("tips", 0, 0, Math.min(0.49, 28 * Math.max(0, a - 0.34)));
  }
  draw();
}
function stop() {
  playing = false;
  $(".play").textContent = "Play";
}
function change(i) {
  mode = i;
  stop();
  sl.value = [506, 0, 1000, 1000, 0][i];
  const [title, h, p, rows, info] = views[i];
  document
    .querySelectorAll("nav button")
    .forEach((b, j) => b.setAttribute("aria-pressed", i === j));
  $(".mono").textContent = "0" + (i + 1) + "  /  " + title;
  $("h1").textContent = h;
  $("p").textContent = p;
  $("aside").textContent = info;
  $("dl").innerHTML = [0, 2, 4]
    .map(
      (j) => "<div><dt>" + rows[j] + "</dt><dd>" + rows[j + 1] + "</dd></div>",
    )
    .join("");
  reset();
  move();
}
function frame(t) {
  if (!playing) return;
  sl.value = Math.min(1000, (t - time) / 7.5);
  move();
  if (sl.value >= 1000) stop();
  else requestAnimationFrame(frame);
}
new GLTFLoader().parse(
  glb.buffer,
  "",
  (g) => {
    g.scene.scale.setScalar(1000);
    scene.add(g.scene);
    g.scene.traverse((o) => {
      if (o.userData.zone) groups[o.userData.zone] = o;
    });
    $(".load").remove();
    views.forEach(([title], i) => {
      const b = document.createElement("button");
      b.textContent = title;
      b.onclick = () => change(i);
      $("nav").append(b);
    });
    const [out, restore, plus] = document.querySelectorAll(".ctrl button");
    restore.onclick = reset;
    const zoom = (k) => {
      cam.zoom = T.MathUtils.clamp(cam.zoom * k, 0.5, 6);
      cam.updateProjectionMatrix();
      draw();
    };
    out.onclick = () => zoom(0.8);
    plus.onclick = () => zoom(1.25);
    sl.oninput = () => {
      stop();
      move();
    };
    $(".play").onclick = () => {
      if (playing) return stop();
      if (+sl.value >= 999 || +sl.value === [506, 0, 1000, 1000, 0][mode])
        sl.value = 0;
      playing = true;
      time = performance.now() - sl.value * 7.5;
      $(".play").textContent = "Pause";
      requestAnimationFrame(frame);
    };
    ctl.addEventListener("change", draw);
    new ResizeObserver(resize).observe(stage);
    change(0);
  },
  (e) => {
    $(".load").textContent = e.message;
  },
);
