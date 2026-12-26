import * as T from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";

export type View = "Exploded" | "Assembled" | "Transfer" | "Contacts";
export type Pose = {
  mode: View;
  spacing: number;
  step: number;
  isolate: string;
  selected: string;
};
type Row = {
  layer: string;
  label: string;
  mat: string;
  xyz: number[];
  tri: number[];
};
const V = T.Vector3;
const finish: Record<string, [number, number, number]> = {
  titanium: [0xcac6bc, 0.86, 0.26],
  steel: [0xbfc2c1, 0.71, 0.34],
  ceramic: [0xd1cec4, 0.3, 0.31],
  foil: [0xc4c6ca, 0.74, 0.45],
  glass: [0x090b0e, 0.55, 0.19],
  smoke: [0x26343d, 0.56, 0.32],
  panel: [0x0d1720, 0.57, 0.29],
  orange: [0xf35817, 0.46, 0.26],
  flex: [0xb66115, 0.44, 0.5],
  gold: [0xd9920b, 0.8, 0.25],
  board: [0x06352b, 0.18, 0.49],
  module: [0x132a23, 0.22, 0.35],
  chrome: [0xd5d8dd, 0.99, 0.15],
  anodized: [0x3e4146, 0.69, 0.35],
  carbon: [0x12171c, 0.18, 0.54],
  milk: [0xf0efe9, 0.08, 0.47],
  rubber: [0x202222, 0.04, 0.67],
  sand: [0xd4ae85, 0.4, 0.42],
};
export const layers = [
  "lens",
  "display",
  "frame",
  "board",
  "cell",
  "rear",
  "wrist",
];
const spacing: Record<string, number> = {
  lens: 46,
  display: 29,
  frame: 16,
  board: -4,
  cell: -16,
  rear: -27,
  wrist: -40,
  fork: -40,
};
const height = [13.5, 12.4, 7, 8, 4.5, 0.75, 0.8];
const smooth = (t: number) => {
  const a = T.MathUtils.clamp(t, 0, 1);
  return a * a * (3 - 2 * a);
};
function decal(
  width: number,
  height: number,
  draw: (g: CanvasRenderingContext2D) => void,
) {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = Math.round((512 * height) / width);
  const ctx = canvas.getContext("2d")!;
  draw(ctx);
  const map = new T.CanvasTexture(canvas);
  map.colorSpace = T.SRGBColorSpace;
  map.anisotropy = 8;
  return new T.Mesh(
    new T.PlaneGeometry(width, height),
    new T.MeshBasicMaterial({ map, transparent: true, depthWrite: false }),
  );
}
function face() {
  return decal(28.7, 34.94, (g) => {
    g.beginPath();
    g.roundRect(0, 0, 512, 623, 79);
    g.clip();
    g.fillStyle = "#06090b";
    g.fillRect(0, 0, 512, 623);
    g.textAlign = "center";
    g.fillStyle = "#e9e9e5";
    g.font = "500 24px sans-serif";
    g.fillText("M E C H 2 X", 256, 82);
    g.font = "500 165px sans-serif";
    g.letterSpacing = "-10px";
    g.fillStyle = "#ffffff";
    g.fillText("10:09", 246, 246);
    g.globalCompositeOperation = "lighter";
    for (let i = 0; i < 130; i++) {
      const f = Math.sin(i * 0.012);
      g.beginPath();
      g.moveTo(-10, 308 + f * 132);
      g.bezierCurveTo(
        213,
        500 - f * 267,
        297,
        191 + 360 * f,
        530,
        410 - f * 121,
      );
      g.strokeStyle = i < 64 ? "#9eafbb90" : "#f959193b";
      g.lineWidth = 1.35;
      g.stroke();
    }
    for (let i = 0; i < 3; i++) {
      g.fillStyle = i === 1 ? "#ff6626" : "#484a50";
      g.beginPath();
      g.arc(170 + 86 * i, 531, i === 1 ? 33 : 25, 0, 2 * Math.PI);
      g.fill();
    }
    g.fillStyle = "white";
    g.fillRect(199, 605, 114, 4);
  });
}
export function setup(
  host: HTMLElement,
  labels: HTMLElement[],
  onPick: (l: string) => void,
  ready: (failure?: boolean) => void,
) {
  const scene = new T.Scene(),
    camera = new T.OrthographicCamera(-80, 80, 80, -80, 1, 1600);
  camera.up.set(0, 0, 1);
  let renderer: T.WebGLRenderer;
  try {
    renderer = new T.WebGLRenderer({
      alpha: true,
      antialias: true,
      preserveDrawingBuffer: true,
    });
  } catch {
    ready(true);
    return;
  }
  renderer.setPixelRatio(Math.min(1.65, devicePixelRatio));
  renderer.outputColorSpace = T.SRGBColorSpace;
  renderer.toneMapping = T.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 0.76;
  renderer.domElement.setAttribute(
    "aria-label",
    "Orbit One mechanical model. Drag to rotate or scroll to zoom.",
  );
  host.appendChild(renderer.domElement);
  const controls = new OrbitControls(camera, renderer.domElement);
  controls.enablePan = false;
  controls.minZoom = 0.65;
  controls.maxZoom = 4.5;
  const room = new RoomEnvironment(),
    pmrem = new T.PMREMGenerator(renderer);
  const env = pmrem.fromScene(room, 0.033);
  scene.environment = env.texture;
  scene.environmentIntensity = 0.53;
  room.dispose();
  pmrem.dispose();
  scene.add(new T.HemisphereLight(0xf8f9ff, 0xf3e7de, 0.61));
  function light(x: number, y: number, z: number, power: number) {
    const l = new T.DirectionalLight(0xffffff, power);
    l.position.set(x, y, z);
    scene.add(l);
  }
  light(-50, -100, 160, 1.73);
  light(95, 60, 75, 0.95);
  light(-20, 20, -75, 1.15);
  const materials: Record<string, T.MeshStandardMaterial> = {};
  for (const [k, [color, metalness, roughness]] of Object.entries(finish))
    materials[k] = new T.MeshStandardMaterial({
      color,
      metalness,
      roughness,
      side: T.DoubleSide,
    });
  const groups: Record<string, T.Group> = {};
  for (const id of [...layers, "fork", "robot", "robotFork", "arm", "straps"]) {
    const group = new T.Group();
    group.name = id;
    groups[id] = group;
    scene.add(group);
  }
  function box(
    g: T.Group,
    m: string,
    w: number,
    h: number,
    d: number,
    x: number,
    y: number,
    z: number,
    r = 0.5,
  ) {
    const obj = new T.Mesh(new RoundedBoxGeometry(w, h, d, 2, r), materials[m]);
    obj.position.set(x, y, z);
    g.add(obj);
    return obj;
  }
  function rod(g: T.Group, m: string, r: number, a: number[], b: number[]) {
    const from = new V(...a),
      to = new V(...b),
      v = to.clone().sub(from);
    const obj = new T.Mesh(
      new T.CylinderGeometry(r, r, v.length(), 48),
      materials[m],
    );
    obj.quaternion.setFromUnitVectors(new V(0, 1, 0), v.normalize());
    obj.position.copy(from).lerp(to, 0.5);
    g.add(obj);
    return obj;
  }
  const straps = groups.straps,
    arm = groups.arm;
  function shadow(group: T.Group, w: number, h: number, z: number) {
    const surface = decal(w, h, (g) => {
      g.scale(1, h / w);
      const gradient = g.createRadialGradient(256, 256, 12, 256, 256, 256);
      gradient.addColorStop(0, "#15191d64");
      gradient.addColorStop(0.55, "#15191d32");
      gradient.addColorStop(1, "#15191d00");
      g.fillStyle = gradient;
      g.fillRect(0, 0, 512, 512);
    });
    surface.position.set(0, 0, z);
    surface.raycast = () => {};
    group.add(surface);
    return surface;
  }
  const trayShadow = shadow(groups.wrist, 69, 82, -2.25);
  shadow(arm, 96, 102, -25);
  const innerShadow = shadow(groups.wrist, 47, 54, 0.04);

  for (const side of [-1, 1]) {
    rod(
      straps,
      "steel",
      0.78,
      [-14, side * 29.15, 1.1],
      [14, side * 29.15, 1.1],
    );
    box(straps, "ceramic", 22, 32, 3.75, 0, side * 43, 1, 1.78);
    for (let k = 0; k < 22; k++)
      box(
        straps,
        "ceramic",
        20,
        1.05,
        0.83,
        0,
        side * (30 + k * 1.31),
        2.8,
        0.4,
      );
  }
  // Robot assembly is illustrative. The socket itself comes from CAD.
  box(arm, "anodized", 54, 62, 5, 0, 0, -6.2, 2.4);
  box(arm, "ceramic", 64, 76, 10, 4, 4, -13.7, 4.6);
  box(arm, "rubber", 64, 76, 3, 4, 4, -19.8, 1.48);
  box(arm, "steel", 64, 76, 3, 4, 4, -22.6, 1.48);
  for (const sign of [-1, 1])
    for (const y of [-19, 19])
      rod(arm, "carbon", 2.23, [sign * 14, y, -1.64], [sign * 14, y, -0.28]);
  const P = [
    [15, 32, -9],
    [28, 41, 21],
    [8, 55, 43],
    [-9, 39, 52],
  ];
  for (let i = 0; i < P.length; i++) {
    const [x, y, z] = P[i],
      r = 9 - i * 1.1;
    rod(arm, "carbon", r, [x, y - 7, z], [x, y + 7, z]);
    rod(arm, "steel", r * 0.85, [x, y - 8, z], [x, y + 8, z]);
    rod(arm, "anodized", r * 0.67, [x, y - 8.3, z], [x, y + 8.3, z]);
    rod(arm, "orange", r * 0.32, [x, y - 8.6, z], [x, y + 8.6, z]);
    if (i) rod(arm, "ceramic", r * 0.87, P[i - 1], P[i]);
  }
  for (const i of [-1, 1]) {
    rod(arm, "steel", 1.8, P[3], [-18, 38 + i * 5, 49]);
    rod(arm, "carbon", 1.5, [-18, 38 + i * 5, 49], [-23, 38 + i * 3, 43]);
  }
  let pose: Pose = {
      mode: "Exploded",
      spacing: 92,
      step: 0,
      isolate: "",
      selected: "",
    },
    disposed = false,
    loaded = false,
    raf = 0;
  let size = 116;
  function render() {
    raf = 0;
    if (disposed || !loaded) return;
    renderer.render(scene, camera);
    const showLabels =
      pose.mode === "Exploded" &&
      !pose.isolate &&
      pose.spacing >= 56 &&
      host.clientWidth > 610 &&
      camera.zoom < 1.25 &&
      Math.abs(camera.position.z) < 170;
    labels.forEach((el, i) => {
      if (!el) return;
      const point = new V(0, 0, height[i])
        .add(groups[layers[i]].position)
        .project(camera);
      const y = (1 - point.y) * 0.5 * host.clientHeight;
      el.hidden = !showLabels || y < 0 || y > host.clientHeight - 6;
      el.style.top = y + "px";
    });
  }
  function request() {
    if (!raf && !disposed) raf = requestAnimationFrame(render);
  }
  function resize() {
    const w = host.clientWidth || 1,
      h = host.clientHeight || 1;
    renderer.setSize(w, h);
    const aspect = w / h;
    const half =
      Math.max(
        size,
        (pose.mode === "Transfer"
          ? 225
          : pose.isolate
            ? 64
            : pose.mode === "Exploded"
              ? 66
              : 86) / aspect,
      ) / 2;
    camera.top = half;
    camera.bottom = -half;
    camera.left = -half * aspect;
    camera.right = half * aspect;
    camera.updateProjectionMatrix();
    request();
  }
  function reset() {
    const mode = pose.mode;
    size = pose.isolate
      ? 66
      : mode === "Exploded"
        ? 119
        : mode === "Transfer"
          ? 146
          : mode === "Contacts"
            ? 103
            : 118;
    const targetZ = pose.isolate
      ? height[layers.indexOf(pose.isolate)]
      : mode === "Exploded"
        ? 7
        : mode === "Transfer"
          ? 4
          : mode === "Contacts"
            ? 3
            : 4;
    controls.target.set(mode === "Transfer" ? 18 : 0, 0, targetZ);
    camera.position
      .copy(controls.target)
      .add(
        pose.isolate
          ? new V(54, -87, 210)
          : mode === "Exploded"
            ? new V(133, -210, 82)
            : mode === "Transfer"
              ? new V(46, -199, 221)
              : mode === "Contacts"
                ? new V(70, -140, -219)
                : new V(83, -147, 204),
      );
    camera.zoom = 1;
    controls.update();
    resize();
  }
  function set(p: Pose) {
    const change = p.mode !== pose.mode || p.isolate !== pose.isolate;
    pose = p;
    const isTransfer = p.mode === "Transfer",
      e = p.mode === "Exploded" ? p.spacing / 100 : 0;
    const progress = p.step;
    const screen = groups.display.getObjectByName("lit");
    if (screen) screen.visible = e > 0 || p.isolate === "display";
    const overlay = groups.lens.getObjectByName("overlay");
    if (overlay) overlay.visible = !e && !p.isolate;
    const lid = materials.glass;
    lid.transparent = !!e || !!p.isolate;
    lid.opacity = lid.transparent ? 0.21 : 1;
    lid.depthWrite = !lid.transparent;
    const wristX = isTransfer ? -54 : 0,
      robotX = 54;
    const x = isTransfer
      ? T.MathUtils.lerp(wristX, robotX, smooth(progress - 2))
      : 0;
    const lift = isTransfer
      ? 32 * (smooth(progress - 1) - smooth(progress - 3))
      : 0;
    for (const id of layers) {
      groups[id].visible = !p.isolate || p.isolate === id;
      groups[id].position.set(
        id === "wrist" ? wristX : x,
        0,
        (id === "wrist" ? 0 : lift) + spacing[id] * e,
      );
    }
    groups.wrist.visible = groups.wrist.visible && p.mode !== "Contacts";
    groups.fork.visible = groups.wrist.visible;
    groups.fork.position.copy(groups.wrist.position);
    groups.fork.position.x += isTransfer ? 45 * smooth(progress) : e * 8;
    groups.straps.visible =
      (isTransfer || p.mode === "Assembled") && !p.isolate;
    groups.straps.position.x = wristX;
    groups.robot.visible =
      groups.arm.visible =
      groups.robotFork.visible =
        isTransfer;
    groups.robot.position.x = robotX;
    groups.arm.position.x = robotX;
    groups.robotFork.position.x = robotX + 45 * (1 - smooth(progress - 4));
    for (const id of ["board", "cell", "display"]) {
      groups[id].visible = groups[id].visible && (!!p.isolate || e > 0);
    }
    innerShadow.visible = !p.isolate && p.mode === "Exploded" && e > 0.2;
    trayShadow.visible = !p.isolate;

    if (change) reset();
    request();
  }
  const mouse = new T.Vector2(),
    ray = new T.Raycaster();
  let downX = 0,
    downY = 0;
  const down = (ev: PointerEvent) => {
    downX = ev.clientX;
    downY = ev.clientY;
  };
  const up = (ev: PointerEvent) => {
    if (
      pose.mode !== "Exploded" ||
      Math.hypot(ev.clientX - downX, ev.clientY - downY) > 5
    )
      return;
    const b = host.getBoundingClientRect();
    mouse.set(
      (2 * (ev.clientX - b.left)) / b.width - 1,
      1 - (2 * (ev.clientY - b.top)) / b.height,
    );
    ray.setFromCamera(mouse, camera);
    const item = ray.intersectObjects(
      Object.values(groups).filter((g) => g.visible),
      true,
    )[0]?.object;
    if (item?.parent)
      onPick(item.parent.name === "fork" ? "wrist" : item.parent.name);
  };
  const obs = new ResizeObserver(resize);
  obs.observe(host);
  controls.addEventListener("change", request);
  host.addEventListener("pointerdown", down);
  host.addEventListener("pointerup", up);
  const abort = new AbortController();
  const embedded = document.querySelector("#orbit-model");
  const data = embedded?.textContent
    ? Promise.resolve(JSON.parse(embedded.textContent))
    : fetch(import.meta.env.BASE_URL + "orbit-c1.json", {
        signal: abort.signal,
      }).then((r) => r.json());
  data
    .then((rows: Row[]) => {
      if (disposed) return;
      for (const row of rows) {
        const geo = new T.BufferGeometry();
        geo.setAttribute("position", new T.Float32BufferAttribute(row.xyz, 3));
        geo.setIndex(row.tri);
        geo.computeVertexNormals();
        const obj = new T.Mesh(geo, materials[row.mat]);
        obj.name = row.label;
        groups[row.layer].add(obj);
      }
      const mask = decal(38.95, 46.95, (g) => {
        g.fillStyle = "#14181de3";
        g.beginPath();
        g.roundRect(0, 0, 512, 617, 126);
        g.fill();
        g.globalCompositeOperation = "destination-out";
        g.beginPath();
        g.roundRect(67, 79, 378, 459, 60);
        g.fill();
        g.globalCompositeOperation = "source-over";
        g.fillStyle = "#ffffff2b";
        g.beginPath();
        g.moveTo(67, 160);
        g.lineTo(67, 283);
        g.lineTo(371, 79);
        g.lineTo(185, 79);
        g.fill();
      });
      mask.position.z = 13.91;
      groups.lens.add(mask);
      const dial = face();
      dial.name = "overlay";
      dial.position.z = 13.92;
      groups.lens.add(dial);
      const screen = decal(28.7, 34.94, (g) => {
        g.beginPath();
        g.roundRect(0, 0, 512, 623, 72);
        g.clip();
        const gradient = g.createLinearGradient(0, 0, 420, 620);
        gradient.addColorStop(0, "#374752");
        gradient.addColorStop(0.55, "#13222b");
        gradient.addColorStop(1, "#416376");
        g.fillStyle = gradient;
        g.fillRect(0, 0, 512, 623);
        g.fillStyle = "#ffffff14";
        for (let i = 0; i < 128; i++) {
          g.fillRect(i * 4, 0, 0.5, 623);
          g.fillRect(0, i * 5, 512, 0.5);
        }
      });
      screen.position.z = 13.11;
      groups.display.add(screen);
      const lit = face();
      lit.name = "lit";
      lit.position.z = 13.12;
      groups.display.add(lit);
      const stamp = decal(14, 10, (g) => {
        g.fillStyle = "#30363a";
        g.font = "bold 54px sans-serif";
        g.fillText("ESP32-S3", 50, 140);
        g.font = "34px sans-serif";
        g.fillText("WROOM-1U", 50, 198);
        for (let i = 0; i < 32; i++)
          g.fillRect(50 + i * 8, 240, 2 + ((i * 3) % 4), 40);
      });
      stamp.position.set(-6, 4, 11.29);
      groups.board.add(stamp);
      const cell = decal(18, 16, (g) => {
        g.fillStyle = "#ebebe8";
        g.font = "bold 64px sans-serif";
        g.fillText("MECH2X", 24, 99);
        g.font = "38px sans-serif";
        g.fillText("ORBIT ONE   /   C1", 24, 167);
        g.fillText("1S    Li-polymer", 24, 247);
        g.fillText("Size study", 24, 308);
        for (let i = 0; i < 48; i++)
          g.fillRect(24 + i * 9, 360, 2 + ((i * 7) % 5), 48);
      });
      cell.position.set(-2, 1.43, 6.17);
      groups.cell.add(cell);
      cell.position.z = 6.44;
      loaded = true;
      set(pose);
      reset();
      ready();
    })
    .catch((e) => {
      if (!disposed) {
        console.error(e);
        ready(true);
      }
    });
  return {
    set,
    reset,
    // Orthographic turntable used by the local film and document exporter.
    frame: (angle: number, elevation: number, zoom: number) => {
      if (raf) cancelAnimationFrame(raf);
      const a = (angle * Math.PI) / 180,
        h = (elevation * Math.PI) / 180;
      camera.position
        .copy(controls.target)
        .add(
          new V(
            Math.sin(a) * Math.cos(h),
            -Math.cos(a) * Math.cos(h),
            Math.sin(h),
          ).multiplyScalar(250),
        );
      camera.lookAt(controls.target);
      camera.zoom = zoom;
      camera.updateProjectionMatrix();
      render();
    },
    zoom: (n: number) => {
      camera.zoom = T.MathUtils.clamp(camera.zoom * n, 0.65, 4.5);
      camera.updateProjectionMatrix();
      request();
    },
    dispose: () => {
      disposed = true;
      abort.abort();
      obs.disconnect();
      controls.dispose();
      cancelAnimationFrame(raf);
      host.removeEventListener("pointerdown", down);
      host.removeEventListener("pointerup", up);
      scene.traverse((o) => {
        if (o instanceof T.Mesh) {
          o.geometry.dispose();
          o.material.map?.dispose();
          o.material.dispose();
        }
      });
      env.dispose();
      renderer.dispose();
      renderer.domElement.remove();
    },
  };
}
