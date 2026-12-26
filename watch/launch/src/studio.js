import * as T from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";

const { sin, cos, PI } = Math;
export const clamp = (v) => Math.min(1, Math.max(0, v));
export const mix = (a, b, t) => a + (b - a) * t;
export function ease(t, a = 0, b = 1) {
  t = clamp((t - a) / (b - a));
  return t * t * (3 - 2 * t);
}
export async function studio(width, height) {
  const renderer = new T.WebGLRenderer({
    antialias: true,
    alpha: true,
    preserveDrawingBuffer: true,
    powerPreference: "high-performance",
  });
  const gl = renderer.getContext();
  console.info(
    "Render device",
    gl.getParameter(
      gl.getExtension("WEBGL_debug_renderer_info").UNMASKED_RENDERER_WEBGL,
    ),
  );
  renderer.setSize(width, height);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFShadowMap;
  renderer.toneMapping = T.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 0.92;
  const scene = new T.Scene(),
    cam = new T.OrthographicCamera(-100, 100, 100, -100, 0.05, 2200);
  const gen = new T.PMREMGenerator(renderer),
    room = new RoomEnvironment();
  scene.environment = gen.fromScene(room, 0.055).texture;
  scene.environmentIntensity = 0.62;
  gen.dispose();
  room.dispose();
  const light = (c, i, x, y, z) => {
    const l = new T.DirectionalLight(c, i);
    l.position.set(x, y, z);
    scene.add(l);
    return l;
  };
  const key = light(0xfff6e8, 2.1, -125, 175, 74),
    edge = light(0xffffff, 2.55, 86, 80, -152),
    fill = light(0xe6edff, 0.35, 130, 0, 110);
  const rim = light(0xff5b13, 1, -120, 28, -140);
  key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048);
  key.shadow.bias = -0.00024;
  key.shadow.normalBias = 0.047;
  key.shadow.radius = 4;
  const floor = new T.Mesh(
    new T.PlaneGeometry(1600, 1600),
    new T.ShadowMaterial({
      opacity: 0.17,
      transparent: true,
      depthWrite: false,
    }),
  );
  floor.rotation.x = -PI / 2;
  floor.receiveShadow = true;
  scene.add(floor);
  const loader = new GLTFLoader();
  const [watch, arm, rover] = await Promise.all(
    [
      "/watch/hardware/waveshare/cad/Orbit-W1.glb",
      "/watch/launch/assets/arm.glb",
      "/watch/launch/assets/rover.glb",
    ].map((path) => loader.loadAsync(path).then((m) => m.scene)),
  );
  watch.scale.setScalar(1000);
  const groups = {},
    stage = new T.Group();
  stage.add(watch);
  scene.add(stage, arm, rover);
  const materials = new Set();
  for (const m of [watch, arm, rover])
    m.traverse((o) => {
      if (o.userData.zone) groups[o.userData.zone] = o;
      if (!o.isMesh) return;
      o.frustumCulled = false;
      o.castShadow = o.receiveShadow = true;
      materials.add(o.material);
      if (o.userData.layer === "dial") o.castShadow = false;
    });
  for (const m of materials) {
    if (["flame", "Tangerine", "signal"].includes(m.name)) {
      m.color.set("#fa4204");
      m.metalness = 0.22;
      m.emissive.set("#fc3e04");
      m.emissiveIntensity = 0.31;
    }
    if (m.name === "glass") {
      m.color.set("#07080a");
      m.roughness = 0.2;
      m.envMapIntensity = 0.25;
    }
    if (m.name === "light") {
      m.emissiveIntensity = 1.8;
    }
    if (m.name === "pearl" || m.name === "Ceramic") {
      m.color.set("#eeeae3");
      m.roughness = 0.3;
      m.metalness = 0.23;
    }
    if (m.name === "ivory") m.color.set("#d2d0c9");
  }
  // Joint pivots are in the authoring units of the Blender rig.
  const pivot = (parent, x, y, z, nodes) => {
    let group = new T.Group();
    group.position.set(x, y, z);
    parent.add(group);
    parent.updateMatrixWorld(true);
    for (const o of nodes) group.attach(o);
    return group;
  };
  const pieces = arm.children.filter((o) => o.isMesh);
  const shoulder = pivot(
    arm,
    -7,
    10,
    0,
    pieces.filter((o) => o.position.y > 8),
  );
  const elbow = pivot(
    shoulder,
    -9,
    17,
    0,
    pieces.filter(
      (o) =>
        o.getWorldPosition(new T.Vector3()).x > -6 &&
        o.getWorldPosition(new T.Vector3()).y > 8,
    ),
  );
  const claw = pivot(
    elbow,
    22,
    8,
    0,
    pieces.filter((o) => o.getWorldPosition(new T.Vector3()).x > 9),
  );
  const wheels = [];
  for (let x of [-10, 10])
    for (let z of [-8.2, 8.2]) {
      const nodes = rover.children.filter(
        (o) =>
          o.isMesh &&
          o.position.x * x > 0 &&
          o.position.z * z > 0 &&
          Math.abs(o.position.z) > 7.9 &&
          o.position.y < 12.6,
      );
      wheels.push(pivot(rover, x, 6, z, nodes));
    }
  const platform = new T.Group();
  const slab = (x, y, z, w, h, d, rad, col, metal = 0.25) => {
    const ob = new T.Mesh(
      new RoundedBoxGeometry(w, h, d, 5, rad),
      new T.MeshStandardMaterial({
        color: col,
        metalness: metal,
        roughness: 0.34,
      }),
    );
    ob.position.set(x, y, z);
    ob.receiveShadow = ob.castShadow = true;
    platform.add(ob);
  };
  slab(0, 1, 0, 51, 2, 24, 0.95, 0x28282b, 0.72);
  slab(0, 0.65, 0, 50.9, 0.25, 23.95, 0.1, 0xff550a, 0.4);
  slab(8, 0.4, 0, 32, 0.75, 19, 0.3, 0x19191a);
  scene.add(platform);
  const zones = "skin donor dial tape watchpcb sled".split(" ");
  const attach = "dock mount bodypcb tips".split(" ");
  const set = (g, x, y, z = 0) => groups[g].position.set(x, y, z);
  const hide = (list) =>
    list.split(" ").forEach((g) => (groups[g].visible = false));
  const showOnly = (list) =>
    Object.entries(groups).forEach(
      ([g, o]) => (o.visible = list.split(" ").includes(g)),
    );
  const output = new T.WebGLRenderTarget(width, height, {
    samples: 4,
    type: T.UnsignedByteType,
    depthBuffer: true,
  });
  output.texture.colorSpace = T.SRGBColorSpace;
  const buf = new Uint8Array(width * height * 4);
  const capture = document.createElement("canvas");
  capture.width = width;
  capture.height = height;
  const trg = capture.getContext("2d", { willReadFrequently: true });
  const raw = new ImageData(new Uint8ClampedArray(buf.buffer), width, height);
  const draw = (
    ctx,
    mode,
    t,
    progress,
    px,
    py,
    size,
    az,
    el,
    look,
    roll = 0,
    night = false,
  ) => {
    const deg = PI / 180;
    for (let o of Object.values(groups)) {
      o.position.set(0, 0, 0);
      o.rotation.set(0, 0, 0);
      o.visible = true;
    }
    stage.rotation.set(0, 0, 0);
    stage.position.set(0, 0, 0);
    stage.scale.setScalar(1);
    stage.visible = !["arm", "rover"].includes(mode);
    platform.visible = mode === "station";
    arm.visible = mode === "arm" || platform.visible;
    rover.visible = mode === "rover";
    arm.position.set(0, 0, 0);
    arm.scale.setScalar(1);
    const a1 = 0.045 * sin(t * 2.25) - 0.06,
      a2 = -0.13 * sin(t * 2.25 + 0.35) + 0.075;
    shoulder.rotation.z = a1;
    elbow.rotation.z = a2;
    claw.rotation.z = -(a1 + a2) * 0.9;
    wheels.forEach((w) => (w.rotation.z = -t * 0.64));
    key.intensity = night ? 1.46 : 1.45;
    edge.intensity = night ? 2.4 : 1.2;
    rim.intensity = night ? 1.45 : 0.18;
    fill.intensity = night ? 0.17 : 0.33;
    scene.environmentIntensity = night ? 0.28 : 0.33;
    // Keep the virtual softbox off the flat PCB faces during the teardown.
    scene.environmentRotation.y =
      mode === "exploded" ? (az + 132) * deg : t * 0.24;
    floor.position.y = -0.12;
    floor.visible = false;
    floor.material.opacity = night ? 0.31 : 0.125;
    if (mode === "wrist") {
      hide("dock mount bodypcb tips");
      floor.visible = false;
      stage.rotation.set(-0.08, 0.17 * sin(t * 0.75), -0.11);
    } else if (mode === "transfer") {
      groups.dial.visible = t < 16.31 || t >= 21.77;
      const lift = ease(t, 17.32, 18.57) - ease(t, 19.87, 20.86);
      const travel = ease(t, 18.34, 20.14);
      for (let g of ["wrist", "strap"]) set(g, -54, 0);
      for (let g of attach)
        set(g, 54, g === "tips" ? Math.min(0.49, 32 * lift) : 0);
      for (let g of zones) set(g, -54 + 108 * travel, 32 * lift);
      set(
        "fork",
        -54 +
          44 * ease(t, 16.44, 17.18) +
          108 * travel -
          44 * ease(t, 20.98, 21.62),
        18 * lift,
      );
      floor.position.y = -12.4;
    } else if (mode === "pcb") {
      showOnly("bodypcb tips watchpcb");
      set("tips", 0, 0.49);
      set("watchpcb", 0, 12 - 6 * progress);
      floor.visible = false;
    } else if (mode === "exploded") {
      hide("strap wrist");
      floor.visible = false;
      let a = ease(t, 38, 39.6) - ease(t, 41.46, 42.73);
      for (const [g, v] of Object.entries({
        skin: 77,
        donor: 55,
        dial: 55,
        tape: 50,
        watchpcb: 39,
        sled: 26,
        dock: 13,
        tips: 0.49,
        mount: -12,
      }))
        set(g, 0, v * a);
      set("fork", 39 * a, 26 * a);
    } else if (mode === "station") {
      hide("strap wrist");
      arm.position.set(-5, 2, 0);
      stage.scale.setScalar(0.272);
      stage.position.set(15, 5.35, 3);
      stage.rotation.y = -0.23;
    } else if (mode === "core") {
      hide("strap wrist dock tips bodypcb mount fork");
      floor.visible = false;
    }
    const u = size / height;
    Object.assign(cam, {
      left: -px * u,
      right: (width - px) * u,
      top: py * u,
      bottom: (py - height) * u,
    });
    cam.updateProjectionMatrix();
    const [tx, ty, tz] = look;
    cam.position.set(
      tx + 470 * sin(az * deg) * cos(el * deg),
      ty + 470 * sin(el * deg),
      tz + 470 * cos(az * deg) * cos(el * deg),
    );
    cam.up.set(0, 1, 0);
    cam.lookAt(tx, ty, tz);
    cam.rotateZ(roll * deg);
    const r =
      mode === "transfer"
        ? 108
        : mode === "exploded"
          ? 120
          : mode === "pcb"
            ? 26
            : ["arm", "rover", "station"].includes(mode)
              ? 45
              : 94;
    Object.assign(key.shadow.camera, {
      left: -r,
      right: r,
      bottom: -r,
      top: r,
      near: 1,
      far: 540,
    });
    key.shadow.camera.updateProjectionMatrix();
    renderer.setRenderTarget(output);
    renderer.render(scene, cam);
    renderer.readRenderTargetPixels(output, 0, 0, width, height, buf);
    renderer.setRenderTarget(null);
    trg.putImageData(raw, 0, 0);
    ctx.save();
    ctx.translate(0, height);
    ctx.scale(1, -1);
    ctx.drawImage(capture, 0, 0);
    ctx.restore();
    if (gl.getError()) throw Error("GPU error");
  };
  return draw;
}
