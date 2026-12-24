<template>
  <TresPerspectiveCamera :position="[0, 7.2, 9.6]" :fov="38" :near="0.1" :far="80" />
  <TresAmbientLight :intensity="1.15" />
  <TresDirectionalLight :position="[-4, 9, 5]" :intensity="2.3" />
  <TresDirectionalLight :position="[5, 4, -6]" :intensity="0.7" color="#7fb8ff" />
  <primitive :object="root" />
</template>

<script setup lang="ts">
// The atomic force microscope's view: a surface in 3D that a cantilever tip scans line by line.
// Each thing done for fun is a group of hills, and the hills are shaped by its goals:
//   a number being worked toward  a hill as tall as the progress so far, with a ring at the target height
//   something already achieved    a full-height hill with a gold cap
//   something to do one day       no hill yet, only the outline of one
//   no goals                      one plain hill
// Picking a feature sends the tip to it and presses on it, which is how an AFM takes a force curve.
// The page owns the text and the panels. This scene reports hover, picks, and readings through "control".
import {
  BoxGeometry,
  BufferAttribute,
  CanvasTexture,
  Color,
  ConeGeometry,
  CylinderGeometry,
  Group,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  PlaneGeometry,
  Raycaster,
  SphereGeometry,
  SRGBColorSpace,
  Sprite,
  SpriteMaterial,
  TorusGeometry,
  Vector2,
  Vector3,
} from "three";
import { useLoop, useTres } from "@tresjs/core";

const props = defineProps<{
  // The fun list: { name, goals? }.
  stops: { name: string; goals?: any[] }[];
  // Shared with the page and read every frame:
  //   hover, click   pointer position from -1 to 1 across the canvas, or null
  //   focus          index of the feature in focus, or -1 for the whole surface
  //   skip, rescan   set true by the page to finish or restart the scan
  //   reduced        true when motion should be kept to a minimum
  //   readout        written here: { state, x, y, z, deflection }
  //   force          written here: 0 to 1 through a press, or -1 when not pressing
  control: Record<string, any>;
}>();

const emit = defineEmits<{
  (event: "hover", index: number): void;
  (event: "pick", index: number): void;
  (event: "scanned"): void;
}>();

const WIDTH = 12; // along x
const DEPTH = 7.6; // along z
const COLUMNS = 150;
const ROWS = 96;
const SCAN_SECONDS = 6;
const FULL = 1.95; // height of a finished hill
const SPREAD = 0.42; // how wide a hill is

const root = new Group();

// ----- Where the hills are -----
type Peak = { x: number; z: number; height: number; kind: "progress" | "done" | "aim" | "plain" };
const centres: [number, number][] = props.stops.map((_, index) => {
  const columns = Math.ceil(props.stops.length / 2);
  return [(index % columns) * (8 / Math.max(1, columns - 1)) - 4, index < columns ? -1.85 : 1.75];
});
const peaks: Peak[] = [];
const peaksOf: Peak[][] = props.stops.map((stop, index) => {
  const [cx, cz] = centres[index];
  const goals = stop.goals?.length ? stop.goals : [null];
  const own = goals.map((goal, place) => {
    const x = cx + (place - (goals.length - 1) / 2) * 0.95;
    if (!goal) return { x, z: cz, height: 1.15, kind: "plain" as const };
    if (goal.done) return { x, z: cz, height: FULL, kind: "done" as const };
    if (goal.aim) return { x, z: cz, height: 0, kind: "aim" as const };
    return { x, z: cz, height: 0.45 + (FULL - 0.45) * Math.min(1, goal.now / goal.target), kind: "progress" as const };
  });
  peaks.push(...own);
  return own;
});

// Height of the finished surface at a point: gentle roughness plus every hill.
function heightAt(x: number, z: number) {
  let y = 0.035 * Math.sin(x * 2.1 + z * 1.3) + 0.025 * Math.sin(z * 3.4 - x * 0.7) + 0.14;
  for (const peak of peaks) {
    if (!peak.height) continue;
    y += peak.height * Math.exp(-((x - peak.x) ** 2 + (z - peak.z) ** 2) / (2 * SPREAD * SPREAD));
  }
  return y;
}

// ----- The surface -----
const geometry = new PlaneGeometry(WIDTH, DEPTH, COLUMNS, ROWS);
geometry.rotateX(-Math.PI / 2);
const position = geometry.attributes.position as BufferAttribute;
const full = new Float32Array(position.count);
for (let index = 0; index < position.count; index++) full[index] = heightAt(position.getX(index), position.getZ(index));
const colours = new Float32Array(position.count * 3);
geometry.setAttribute("color", new BufferAttribute(colours, 3));
const surface = new Mesh(geometry, new MeshStandardMaterial({ vertexColors: true, roughness: 0.55, metalness: 0.05 }));
root.add(surface);
// A slab under it, so the surface reads as the top of a sample.
const slab = new Mesh(new BoxGeometry(WIDTH, 0.5, DEPTH), new MeshStandardMaterial({ color: "#0a1826", roughness: 0.9 }));
slab.position.y = -0.26;
root.add(slab);

// The colours AFM software gives a height image: deep blue, through blue, to gold and near white.
const ramp = [new Color("#143e66"), new Color("#2f7fc4"), new Color("#ffd27a"), new Color("#fff6dc")];
const shade = new Color();
function paint(index: number, height: number, shown: number) {
  const level = Math.min(0.999, Math.max(0, height / FULL)) * (ramp.length - 1);
  const low = Math.floor(level);
  shade.copy(ramp[low]).lerp(ramp[low + 1], level - low);
  // Unscanned ground is a dim, flat blue-grey.
  colours[index * 3] = 0.05 + (shade.r - 0.05) * shown;
  colours[index * 3 + 1] = 0.09 + (shade.g - 0.09) * shown;
  colours[index * 3 + 2] = 0.13 + (shade.b - 0.13) * shown;
}

// front: the z the scan has reached. Everything behind it is shown at its real height.
let front = -DEPTH / 2;
function redraw() {
  for (let index = 0; index < position.count; index++) {
    const shown = Math.min(1, Math.max(0, (front - position.getZ(index)) / 0.3));
    const eased = shown * shown * (3 - 2 * shown);
    position.setY(index, full[index] * eased);
    paint(index, full[index] * eased, eased);
  }
  position.needsUpdate = true;
  (geometry.attributes.color as BufferAttribute).needsUpdate = true;
  geometry.computeVertexNormals();
}

// The bright line where the tip is scanning.
const scanLine = new Mesh(new BoxGeometry(WIDTH, 0.02, 0.05), new MeshBasicMaterial({ color: "#9fe0ff" }));
root.add(scanLine);

// ----- Goal markers -----
const markers: { object: any; z: number; base: number }[] = [];
for (const peak of peaks) {
  let object: any = null;
  let base = 0.9;
  if (peak.kind === "progress") {
    // A ring at the height the hill will reach when the goal is met.
    object = new Mesh(new TorusGeometry(0.3, 0.014, 8, 40), new MeshBasicMaterial({ color: "#ffd27a", transparent: true, opacity: 0 }));
    object.rotation.x = Math.PI / 2;
    object.position.set(peak.x, FULL + 0.06, peak.z);
  } else if (peak.kind === "done") {
    object = new Mesh(new SphereGeometry(0.085, 20, 14), new MeshBasicMaterial({ color: "#ffe9a8", transparent: true, opacity: 0 }));
    object.position.set(peak.x, FULL + 0.2, peak.z);
    base = 1;
  } else if (peak.kind === "aim") {
    // The outline of a hill that is not there yet.
    object = new Mesh(new ConeGeometry(0.62, FULL, 18, 4, true), new MeshBasicMaterial({ color: "#9fd0ff", wireframe: true, transparent: true, opacity: 0 }));
    object.position.set(peak.x, FULL / 2 + 0.06, peak.z);
    base = 0.45;
  }
  if (!object) continue;
  root.add(object);
  markers.push({ object, z: peak.z, base });
}

// ----- Labels and click boxes -----
function nameTag(text: string) {
  const canvas = document.createElement("canvas");
  const ctx = canvas.getContext("2d")!;
  const font = "600 40px 'Geist', system-ui, sans-serif";
  ctx.font = font;
  const width = Math.ceil(Math.max(ctx.measureText(text).width, text.length * 21) + 70);
  canvas.width = width + 16;
  canvas.height = 112;
  ctx.font = font;
  ctx.fillStyle = "rgba(6, 16, 26, 0.88)";
  ctx.beginPath();
  ctx.roundRect(8, 20, width, 72, 36);
  ctx.fill();
  ctx.strokeStyle = "rgba(255, 255, 255, 0.55)";
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = "#ffffff";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(text, 8 + width / 2, 58, width - 40);
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  const sprite = new Sprite(new SpriteMaterial({ map: texture, transparent: true, depthTest: false, opacity: 0 }));
  sprite.scale.set((0.62 * canvas.width) / 112, 0.62, 1);
  sprite.renderOrder = 10;
  return sprite;
}
const tags = props.stops.map((stop, index) => {
  const tag = nameTag(stop.name);
  tag.position.set(centres[index][0], FULL + 0.85, centres[index][1]);
  root.add(tag);
  return tag;
});
const boxes = props.stops.map((_, index) => {
  const width = Math.max(1.8, peaksOf[index].length * 0.95 + 1);
  const hit = new Mesh(new BoxGeometry(width, FULL + 0.6, 2.2), new MeshBasicMaterial());
  hit.position.set(centres[index][0], (FULL + 0.6) / 2, centres[index][1]);
  hit.visible = false;
  hit.userData.index = index;
  root.add(hit);
  return hit;
});

// ----- The cantilever -----
// Its origin is the very point of the tip, so placing the group on the surface puts the tip in contact.
const lever = new Group();
const steel = new MeshStandardMaterial({ color: "#d5dde2", roughness: 0.25, metalness: 0.9 });
const point = new Mesh(new ConeGeometry(0.09, 0.3, 4), steel);
point.rotation.x = Math.PI;
point.position.y = 0.15;
lever.add(point);
const beam = new Group();
beam.position.set(0, 0.3, 0);
const arm = new Mesh(new BoxGeometry(1.5, 0.045, 0.24), steel);
arm.position.x = 0.7;
beam.add(arm);
// The cantilever is not left hanging in the air. It grows out of a silicon chip, the chip is clipped
// into a probe holder, and the holder's arm runs up to the microscope head, out of view.
const silicon = new MeshStandardMaterial({ color: "#3d4b5c", roughness: 0.18, metalness: 0.85 });
const body = new MeshStandardMaterial({ color: "#59636b", roughness: 0.45, metalness: 0.6 });
const chip = new Mesh(new BoxGeometry(0.75, 0.2, 0.72), silicon);
chip.position.set(1.78, 0.08, 0);
beam.add(chip);
// The holder's seat under the chip's far end, and the spring clip that presses the chip into it.
const seat = new Mesh(new BoxGeometry(1.0, 0.3, 1.0), body);
seat.position.set(2.45, 0.12, 0);
beam.add(seat);
const clip = new Mesh(new BoxGeometry(0.75, 0.035, 0.2), steel);
clip.position.set(2.05, 0.215, 0);
clip.rotation.z = 0.06;
beam.add(clip);
const clipScrew = new Mesh(new CylinderGeometry(0.07, 0.07, 0.06, 16), steel);
clipScrew.position.set(2.42, 0.3, 0);
beam.add(clipScrew);
// The arm: up and away from the sample at an angle, as probe holders are, to leave the laser a
// clear line to the cantilever.
const ARM_LENGTH = 9;
const ARM_TILT = 1.05;
const holderArm = new Mesh(new BoxGeometry(ARM_LENGTH, 0.42, 0.7), body);
holderArm.rotation.z = ARM_TILT;
holderArm.position.set(2.7 + (Math.cos(ARM_TILT) * ARM_LENGTH) / 2, 0.2 + (Math.sin(ARM_TILT) * ARM_LENGTH) / 2, 0);
beam.add(holderArm);
lever.add(beam);
// The laser that reads the bend: down from the head onto the back of the cantilever and off again
// to the detector. Both ends are up in the head, out of view.
const laser = new MeshBasicMaterial({ color: "#ff4338", transparent: true, opacity: 0.85 });
const RAY = 9;
for (const lean of [-0.24, 0.3]) {
  const ray = new Mesh(new CylinderGeometry(0.012, 0.012, RAY, 6), laser);
  ray.position.set(0.25 + (lean * RAY) / 2, 0.33 + (RAY / 2) * Math.cos(lean), 0);
  ray.rotation.z = -lean;
  lever.add(ray);
}
// The spot of laser light on the back of the cantilever.
const laserSpot = new Mesh(new CylinderGeometry(0.05, 0.05, 0.004, 16), new MeshBasicMaterial({ color: "#ff8a7a" }));
laserSpot.position.set(0.25, 0.026, 0);
beam.add(laserSpot);
// The cantilever is mounted at a slope, as in a real AFM, so that only the tip is near the sample
// and the chip and holder behind it stay well above.
const TILT = 0.2;
beam.rotation.z = TILT;
// How high the tip has to be at (x, z) for the whole probe to clear the surface. Usually that is
// the surface under the tip itself. Beside a hill it is higher: there the tip lifts, and the
// cantilever and chip pass over the hill and not through it.
function clearHeight(x: number, z: number) {
  let y = heightAt(x, z);
  for (let along = 0.12; along <= 3; along += 0.16) {
    // The underside of the probe, this far back from the tip.
    const under = 0.22 + TILT * 0.95 * along;
    for (const across of [-0.45, 0, 0.45]) y = Math.max(y, heightAt(x + along, z + across) - under);
  }
  return y;
}
root.add(lever);

// ----- Interaction and motion -----
const raycaster = new Raycaster();
const pointer = new Vector2();
const cameraGoal = new Vector3();
const lookGoal = new Vector3();
const look = new Vector3(0, 0.4, 0.3);
const tint = new Color();
const WHITE = new Color("#ffffff");
const GOLD = new Color("#ffd27a");
let hovered = -1;
let scanning = true;
let clock = 0;
let cameraReady = false;
let lastFocus = -1;
// A press: the tip travels to a hill, comes down onto it, pushes, and lifts off.
let press = -1; // seconds into the press, or -1 when not pressing
const PRESS_SECONDS = 1.9;
const tipAt = new Vector3(0, 2.4, 0);

const { camera: activeCamera } = useTres();
// Without this the closed view stays in memory. See the composable for why.
useReleaseScene();
const { onBeforeRender } = useLoop();

function featureUnder(at: { x: number; y: number }, camera: any) {
  pointer.set(at.x, at.y);
  raycaster.setFromCamera(pointer, camera);
  const hit = raycaster.intersectObjects(boxes)[0];
  return hit ? (hit.object.userData.index as number) : -1;
}

function finishScan() {
  front = DEPTH / 2 + 0.4;
  scanning = false;
  redraw();
  emit("scanned");
}

redraw();

onBeforeRender(({ delta, elapsed }) => {
  const camera = activeCamera.value as any;
  if (!camera) return;
  const dt = Math.min(delta, 0.05);
  const control = props.control;

  if (control.rescan) {
    control.rescan = false;
    scanning = true;
    clock = 0;
    front = -DEPTH / 2;
    press = -1;
  }
  if (scanning && (control.skip || control.reduced)) finishScan();
  control.skip = false;

  // Pointer.
  if (control.click) {
    emit("pick", scanning ? -1 : featureUnder(control.click, camera));
    control.click = null;
  }
  const under = control.hover && !scanning ? featureUnder(control.hover, camera) : -1;
  if (under !== hovered) {
    hovered = under;
    emit("hover", hovered);
  }

  const focus: number = scanning ? -1 : (control.focus ?? -1);
  if (focus !== lastFocus) {
    lastFocus = focus;
    press = focus >= 0 && !control.reduced ? 0 : -1;
    if (focus >= 0 && control.reduced) control.force = 1;
    if (focus < 0) control.force = -1;
  }

  // ----- The tip -----
  let deflection = 0;
  let state = "holding";
  if (scanning) {
    clock += dt;
    front = -DEPTH / 2 + (clock / SCAN_SECONDS) * (DEPTH + 0.4);
    const x = Math.sin(clock * 7.5) * (WIDTH / 2) * 0.96;
    const z = Math.min(DEPTH / 2, front);
    const height = clearHeight(x, z);
    tipAt.set(x, height, z);
    // The cantilever bends with the slope it is climbing.
    deflection = (heightAt(x + 0.08, z) - heightAt(x - 0.08, z)) * 2.2;
    redraw();
    state = "scanning";
    if (clock >= SCAN_SECONDS) finishScan();
  } else if (focus >= 0) {
    // The tallest hill of the feature in focus, or its centre if it has none yet.
    const target = peaksOf[focus].reduce((best, peak) => (peak.height > best.height ? peak : best), peaksOf[focus][0]);
    const top = heightAt(target.x, target.z);
    let lift = 0.7;
    if (press >= 0) {
      press += dt;
      const part = press / PRESS_SECONDS;
      // Travel, come down, push in, lift away.
      if (part < 0.3) lift = 0.7;
      else if (part < 0.55) lift = 0.7 * (1 - (part - 0.3) / 0.25);
      else if (part < 0.7) lift = -0.05 * Math.sin(((part - 0.55) / 0.15) * Math.PI);
      else lift = 0.7 * Math.min(1, (part - 0.7) / 0.3);
      const pressing = Math.min(1, Math.max(0, (part - 0.3) / 0.7));
      control.force = pressing;
      deflection = part >= 0.55 && part < 0.7 ? Math.sin(((part - 0.55) / 0.15) * Math.PI) : part >= 0.7 && part < 0.78 ? -0.5 : 0;
      state = "pressing";
      if (part >= 1) {
        press = -1;
        control.force = 1;
      }
    }
    const ease = control.reduced ? 1 : Math.min(1, dt * 5);
    tipAt.x += (target.x - tipAt.x) * ease;
    tipAt.z += (target.z - tipAt.z) * ease;
    tipAt.y += (top + lift - tipAt.y) * (control.reduced ? 1 : Math.min(1, dt * 12));
  } else {
    // Whole surface: the tip waits above the middle.
    const ease = control.reduced ? 1 : Math.min(1, dt * 3);
    tipAt.x += (0 - tipAt.x) * ease;
    tipAt.z += (0 - tipAt.z) * ease;
    tipAt.y += (2.6 - tipAt.y) * ease;
  }
  lever.position.copy(tipAt);
  beam.rotation.z = TILT + deflection * 0.09;
  scanLine.visible = scanning;
  scanLine.position.set(0, 0.03, Math.min(DEPTH / 2, front));

  control.readout = {
    state,
    x: tipAt.x / WIDTH + 0.5,
    y: tipAt.z / DEPTH + 0.5,
    z: tipAt.y,
    deflection,
  };

  // ----- Markers and labels appear as the scan passes them -----
  for (const marker of markers) {
    const shown = Math.min(1, Math.max(0, (front - marker.z - 0.6) / 0.5));
    marker.object.material.opacity = shown * marker.base;
    if (marker.object.geometry.type === "TorusGeometry" && !control.reduced) marker.object.rotation.z = elapsed * 0.6;
  }
  tags.forEach((tag, index) => {
    const shown = Math.min(1, Math.max(0, (front - centres[index][1] - 0.6) / 0.5));
    const material = tag.material as SpriteMaterial;
    // The feature in focus needs no label: its card names it. The others step back.
    const dimmed = focus < 0 ? 1 : focus === index ? 0 : 0.3;
    material.opacity += (shown * dimmed - material.opacity) * Math.min(1, dt * 8);
    material.color.copy(tint.copy(WHITE).lerp(GOLD, index === focus || index === hovered ? 1 : 0));
  });

  // ----- Camera: the whole surface, or in close on the feature in focus -----
  const aspect = camera.aspect || 1.6;
  // A narrow view stands further back so the whole width still fits.
  const back = Math.max(1, 1.55 / aspect);
  if (focus >= 0) {
    const [cx, cz] = centres[focus];
    cameraGoal.set(cx * 0.8, 3.9 * back, cz + 5.4 * back);
    lookGoal.set(cx, 0.9, cz);
  } else {
    const sway = control.hover && !control.reduced ? control.hover.x * 0.5 : 0;
    cameraGoal.set(sway, 7.2 * back, 9.6 * back);
    lookGoal.set(0, 0.4, 0.3);
  }
  const ease = control.reduced || !cameraReady ? 1 : Math.min(1, dt * 3);
  camera.position.lerp(cameraGoal, ease);
  look.lerp(lookGoal, ease);
  camera.lookAt(look);
  cameraReady = true;
});

onBeforeUnmount(() => {
  root.traverse((object: any) => {
    object.geometry?.dispose?.();
    object.material?.map?.dispose?.();
    object.material?.dispose?.();
  });
});
</script>
